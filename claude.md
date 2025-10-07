# PDF to MCQ Generator - Flutter App with Supabase

## Project Overview
A Flutter mobile application that accepts PDF files, extracts their content, and generates multiple-choice questions using OpenAI GPT-3.5 Turbo.

## Technology Stack

### Frontend (Flutter)
- **flutter_riverpod** - State management
- **supabase_flutter** - Supabase client (Auth, Storage, Database, Edge Functions)
- **file_picker** - PDF file selection
- **dio** - HTTP client for API requests
- **flutter_dotenv** - Environment variables management

### Backend (Supabase)
- **Supabase Auth** - User authentication
- **Supabase Storage** - PDF file storage
- **Supabase Database** - PostgreSQL for data persistence
- **Supabase Edge Functions** - Serverless functions (Deno runtime)

### AI & Processing
- **OpenAI GPT-3.5 Turbo** - MCQ generation
- **pdf-parse** (npm package) - PDF text extraction in Edge Functions

## Architecture Flow

```
1. User logs in → Supabase Auth
2. User selects PDF → file_picker
3. Upload PDF → Supabase Storage
4. Trigger Edge Function → process-pdf
5. Edge Function:
   ├─ Download PDF from Storage
   ├─ Extract text with pdf-parse
   ├─ Send to OpenAI GPT-3.5
   ├─ Parse MCQ response
   └─ Save to Database
6. Display questions → Quiz UI
7. User takes quiz → Save results
```

## Database Schema

### Tables

#### pdf_documents
```sql
- id (uuid, primary key)
- user_id (uuid, foreign key to auth.users)
- file_path (text) - Storage path
- filename (text)
- uploaded_at (timestamp)
- status (text) - 'processing' | 'completed' | 'failed'
- error_message (text, nullable)
```

#### questions
```sql
- id (uuid, primary key)
- document_id (uuid, foreign key to pdf_documents)
- question_text (text)
- options (jsonb) - Array of 4 options
- correct_answer (integer) - Index of correct option (0-3)
- created_at (timestamp)
- difficulty (text, nullable) - 'easy' | 'medium' | 'hard'
```

#### quiz_attempts
```sql
- id (uuid, primary key)
- user_id (uuid, foreign key to auth.users)
- document_id (uuid, foreign key to pdf_documents)
- answers (jsonb) - User's answers
- score (integer)
- total_questions (integer)
- completed_at (timestamp)
```

### Storage Buckets
- **pdfs** - For storing uploaded PDF files
  - Max file size: 50MB (configurable)
  - Allowed MIME types: application/pdf
  - Row Level Security policies applied

## Implementation Phases

### Phase 1: Project Setup (Day 1)
- [X] Initialize Flutter project with folder structure:
  - `lib/main.dart`
  - `lib/core/` - constants, utils, config
  - `lib/features/` - auth, upload, quiz, history
  - `lib/shared/` - providers, models, widgets
  - `lib/services/` - API services
- [X] Add dependencies to `pubspec.yaml`:
  - supabase_flutter
  - flutter_riverpod
  - file_picker
  - dio
  - flutter_dotenv
- [X] Create `.env` file for Supabase URL and anon key
- [X] Setup Supabase project in dashboard

### Phase 2: Supabase Backend Setup (Day 1-2)
- [ ] Create database tables with RLS policies
- [ ] Setup Storage bucket with security policies
- [ ] Create Edge Function project structure
- [ ] Configure Edge Function secrets (OpenAI API key)
- [ ] Test database connections

### Phase 3: Authentication (Day 2-3)
- [ ] Create simple auth UI screens:
  - Login screen (email + password)
  - Register screen (email + password)
- [ ] Implement Riverpod auth providers for user state management
- [ ] Add auth persistence using Supabase session management
- [ ] Setup protected route navigation (redirect to login if not authenticated)

### Phase 4: PDF Upload Flow (Day 3-4)
- [ ] Create home screen with upload button
- [ ] Integrate `file_picker` for PDF selection
- [ ] Implement upload to Supabase Storage:
  - Progress indicator
  - Error handling
  - File validation (size, type)
- [ ] Create document list screen
- [ ] Add real-time status updates

### Phase 5: Edge Function - PDF Processing (Day 4-6)
- [ ] Setup Deno environment for Edge Functions locally
- [ ] Import npm dependencies using npm specifiers (pdf-parse)
- [ ] Implement PDF text extraction logic
- [ ] Create text chunking logic to handle token limits
- [ ] Integrate OpenAI API:
  - Design prompt template for MCQ generation
  - Implement API calls with retry logic for rate limits
  - Parse and validate JSON responses
- [ ] Insert generated questions into database
- [ ] Update document status (completed/failed)
- [ ] Add comprehensive error handling and logging

### Phase 6: Quiz Interface (Day 6-8)
- [ ] Questions list screen (show all generated questions)
- [ ] Quiz taking screen:
  - Question display with navigation
  - Multiple choice options
  - Answer selection
  - Progress indicator
  - Timer (optional)
- [ ] Results screen:
  - Score display
  - Correct/incorrect answers review
  - Performance statistics
- [ ] Save quiz attempts to database

### Phase 7: State Management (Day 8-9)
- [ ] Create Riverpod providers:
  - `supabaseClientProvider` - Singleton instance
  - `authProvider` - User authentication
  - `documentsProvider` - PDF documents list
  - `questionsProvider` - Questions for document
  - `quizStateProvider` - Current quiz state
  - `historyProvider` - Past quiz attempts
- [ ] Implement state persistence where needed
- [ ] Add optimistic updates for better UX

### Phase 8: History & Additional Features (Day 9-10)
- [ ] Quiz history screen
- [ ] Document management (delete, re-quiz)
- [ ] Filter and search functionality
- [ ] Statistics dashboard (optional)

### Phase 9: Testing & Polish (Day 10-12)
- [ ] Add error boundaries and error screens
- [ ] Implement loading states throughout
- [ ] Add user feedback (snackbars, dialogs)
- [ ] Write unit tests for providers
- [ ] Widget tests for UI components
- [ ] Integration tests for critical flows
- [ ] Performance optimization
- [ ] Accessibility improvements

### Phase 10: Deployment Preparation (Day 12-14)
- [ ] Environment configuration (dev/prod)
- [ ] Build configurations
- [ ] App icons and splash screens
- [ ] Privacy policy and terms
- [ ] Beta testing
- [ ] Bug fixes and refinements

## Key Implementation Details

### Authentication Flow
- Use Supabase Auth's built-in email/password authentication
- Register: `supabase.auth.signUp(email, password)`
- Login: `supabase.auth.signInWithPassword(email, password)`
- Auto-login using session persistence
- Logout: `supabase.auth.signOut()`

### Edge Function - PDF Processing Flow
1. Receive document ID from Flutter app
2. Download PDF from Supabase Storage using the file path
3. Extract text using `pdf-parse` npm package
4. Chunk text if needed (GPT-3.5 has token limits ~4096 tokens)
5. Call OpenAI API with prompt to generate MCQs
6. Parse JSON response from OpenAI
7. Insert questions into database
8. Update document status to 'completed' or 'failed'
9. Return response to client

### OpenAI Prompt Template
**Objective**: Generate multiple choice questions from extracted PDF text

**Prompt Structure**:
- Role: "You are an expert educator"
- Task: "Generate 10 multiple choice questions from the following text"
- Rules:
  - Questions should test comprehension and key concepts
  - Each question must have exactly 4 options
  - Only one option should be correct
  - Include varied difficulty levels (easy, medium, hard)
  - Return ONLY valid JSON, no additional text
- Format: JSON array with fields: `question`, `options` (array of 4), `correctAnswer` (index 0-3), `difficulty`
- Input: Extracted PDF text

### Flutter PDF Upload Flow
1. User taps upload button
2. Use `file_picker` to select PDF (filter: only .pdf files)
3. Validate file (size < 50MB, type = application/pdf)
4. Show loading indicator
5. Upload to Supabase Storage (path: `{user_id}/{timestamp}.pdf`)
6. Create record in `pdf_documents` table with status 'processing'
7. Invoke Edge Function `process-pdf` with document ID
8. Listen for real-time updates on document status
9. Navigate to processing/result screen

### Riverpod State Management Structure
- **supabaseClientProvider**: Singleton Supabase client instance
- **authProvider**: Stream of current user auth state (login/logout)
- **documentsProvider**: Stream of user's uploaded PDF documents
- **questionsProvider**: Questions for selected document
- **quizStateProvider**: Current quiz state (selected answers, score, progress)
- **historyProvider**: Past quiz attempts with scores

## Security Considerations

### Row Level Security (RLS) Policies

```sql
-- pdf_documents table
CREATE POLICY "Users can only see their own documents"
  ON pdf_documents FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own documents"
  ON pdf_documents FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- questions table
CREATE POLICY "Users can see questions for their documents"
  ON questions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM pdf_documents
      WHERE pdf_documents.id = questions.document_id
      AND pdf_documents.user_id = auth.uid()
    )
  );

-- Storage bucket policies
CREATE POLICY "Users can upload their own PDFs"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'pdfs' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
```

### Environment Variables
- **Flutter (.env file)**:
  - SUPABASE_URL
  - SUPABASE_ANON_KEY
- **Edge Function (Supabase secrets)**:
  - OPENAI_API_KEY

## Cost Considerations

### OpenAI API Costs (GPT-3.5 Turbo)
- Input: $0.50 per 1M tokens
- Output: $1.50 per 1M tokens
- Estimated cost per PDF: $0.01 - $0.05 (depending on size)

### Supabase Costs (Free Tier)
- Database: 500MB included
- Storage: 1GB included
- Edge Functions: 500K invocations/month
- Bandwidth: 5GB included

## Performance Optimization

1. **Text Chunking**: Split large PDFs to stay within token limits
2. **Caching**: Cache generated questions in local storage
3. **Lazy Loading**: Load questions on-demand
4. **Debouncing**: Prevent duplicate Edge Function calls
5. **Connection Pooling**: Reuse Supabase client instances

## Error Handling Scenarios

1. **PDF Upload Fails**: Show retry option, check file size/format
2. **Edge Function Timeout**: Implement retry with exponential backoff
3. **OpenAI API Error**: Fallback message, log for debugging
4. **Network Issues**: Offline mode with local cache
5. **Invalid PDF**: Text extraction fails - notify user

## Testing Strategy

### Unit Tests
- Riverpod provider logic
- Data models and parsing
- Utility functions

### Widget Tests
- Authentication screens
- Quiz interface
- Results display

### Integration Tests
- End-to-end upload flow
- Quiz completion flow
- Auth flow

## Future Enhancements

1. **Advanced Features**
   - Custom question count (5, 10, 15, 20)
   - Question difficulty selection
   - True/False questions
   - Fill-in-the-blank questions
   - Export quiz as PDF/JSON

2. **Collaboration**
   - Share quizzes with other users
   - Public quiz library
   - Leaderboards

3. **Analytics**
   - Performance tracking over time
   - Topic-wise analysis
   - Learning recommendations

4. **Multi-language Support**
   - Internationalization (i18n)
   - PDF text in multiple languages

5. **Offline Mode**
   - Download quizzes for offline use
   - Sync when back online

## Development Timeline

- **Week 1**: Setup, Auth, PDF Upload, Edge Function basics
- **Week 2**: MCQ Generation, Quiz Interface, Testing, Polish

**Total MVP Development Time: 2 weeks**

## Next Steps

1. Create Supabase project in dashboard
2. Setup Flutter project locally
3. Configure environment variables
4. Begin Phase 2 implementation

---
