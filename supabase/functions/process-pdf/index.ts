import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RequestBody {
  documentId: string;
}

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Parse request body
    const { documentId } = await req.json() as RequestBody;

    if (!documentId) {
      throw new Error('Document ID is required');
    }

    console.log(`Processing document: ${documentId}`);

    // 1. Fetch document details from database
    const { data: document, error: docError } = await supabaseClient
      .from('pdf_documents')
      .select('*')
      .eq('id', documentId)
      .single();

    if (docError || !document) {
      throw new Error(`Document not found: ${docError?.message}`);
    }

    // 2. Download PDF from storage
    const { data: pdfData, error: downloadError } = await supabaseClient
      .storage
      .from('pdfs')
      .download(document.file_path);

    if (downloadError || !pdfData) {
      throw new Error(`Failed to download PDF: ${downloadError?.message}`);
    }

    console.log('PDF downloaded successfully');

    // 3. Extract text from PDF
    const pdfText = await extractTextFromPDF(pdfData);

    if (!pdfText || pdfText.trim().length === 0) {
      throw new Error('No text could be extracted from the PDF');
    }

    console.log(`Extracted ${pdfText.length} characters from PDF`);

    // 4. Generate MCQs using OpenAI
    const questions = await generateMCQs(pdfText);

    if (!questions || questions.length === 0) {
      throw new Error('No questions were generated');
    }

    console.log(`Generated ${questions.length} questions`);

    // 5. Save questions to database
    const questionsToInsert = questions.map(q => ({
      document_id: documentId,
      question_text: q.question,
      options: q.options,
      correct_answer: q.correctAnswer,
      difficulty: q.difficulty || 'medium',
    }));

    const { error: insertError } = await supabaseClient
      .from('questions')
      .insert(questionsToInsert);

    if (insertError) {
      throw new Error(`Failed to save questions: ${insertError.message}`);
    }

    // 6. Update document status to completed
    const { error: updateError } = await supabaseClient
      .from('pdf_documents')
      .update({ status: 'completed' })
      .eq('id', documentId);

    if (updateError) {
      console.error('Failed to update document status:', updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully generated ${questions.length} questions`,
        questionCount: questions.length,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error processing PDF:', error);

    // Try to update document status to failed
    if (error instanceof Error) {
      try {
        const { documentId } = await req.json() as RequestBody;
        const supabaseClient = createClient(
          Deno.env.get('SUPABASE_URL') ?? '',
          Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        );

        await supabaseClient
          .from('pdf_documents')
          .update({
            status: 'failed',
            error_message: error.message
          })
          .eq('id', documentId);
      } catch (updateError) {
        console.error('Failed to update error status:', updateError);
      }
    }

    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});

/**
 * Extract text from PDF using pdf-parse npm package
 */
async function extractTextFromPDF(pdfBlob: Blob): Promise<string> {
  try {
    // Import pdf-parse dynamically
    const pdfParse = (await import('npm:pdf-parse@1.1.1')).default;

    // Convert Blob to ArrayBuffer
    const arrayBuffer = await pdfBlob.arrayBuffer();
    const buffer = new Uint8Array(arrayBuffer);

    // Parse PDF
    const data = await pdfParse(buffer);

    return data.text;
  } catch (error) {
    console.error('PDF extraction error:', error);
    throw new Error(`Failed to extract text from PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate MCQs using OpenAI GPT-3.5 Turbo
 */
async function generateMCQs(text: string): Promise<Question[]> {
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');

  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }

  // Chunk text if it's too long (GPT-3.5 has ~4096 token limit)
  const maxChars = 12000; // Roughly 3000 tokens
  const textToProcess = text.length > maxChars ? text.substring(0, maxChars) : text;

  const prompt = `You are an expert educator. Generate 10 multiple choice questions from the following text.

Rules:
1. Questions should test comprehension and key concepts
2. Each question must have exactly 4 options
3. Only one option should be correct
4. Include varied difficulty levels (easy, medium, hard)
5. Return ONLY valid JSON, no additional text or markdown
6. Use this exact format:

[
  {
    "question": "Question text here?",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"],
    "correctAnswer": 0,
    "difficulty": "easy"
  }
]

Text to process:
${textToProcess}

Generate the questions now:`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that generates educational multiple choice questions. Always respond with valid JSON only.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI API error: ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error('No content received from OpenAI');
    }

    // Parse the JSON response
    // Remove markdown code blocks if present
    let jsonContent = content.trim();
    if (jsonContent.startsWith('```json')) {
      jsonContent = jsonContent.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (jsonContent.startsWith('```')) {
      jsonContent = jsonContent.replace(/```\n?/g, '');
    }

    const questions = JSON.parse(jsonContent) as Question[];

    // Validate questions
    if (!Array.isArray(questions)) {
      throw new Error('Invalid response format: expected array');
    }

    // Validate each question
    questions.forEach((q, index) => {
      if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
        throw new Error(`Invalid question format at index ${index}`);
      }
      if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
        throw new Error(`Invalid correct answer at index ${index}`);
      }
    });

    return questions;

  } catch (error) {
    console.error('OpenAI error:', error);
    throw new Error(`Failed to generate questions: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
