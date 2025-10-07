# Supabase Backend Setup Guide

This guide will help you set up the Supabase backend for the PDF MCQ Generator app.

## Prerequisites

- Supabase account (free tier is sufficient)
- Supabase CLI installed (optional, but recommended)
- OpenAI API key

## Step 1: Create Supabase Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click "New Project"
3. Fill in project details:
   - **Name**: pdf-mcq-generator (or your preferred name)
   - **Database Password**: Choose a strong password (save it securely)
   - **Region**: Choose closest to your users
4. Click "Create new project"
5. Wait for the project to be provisioned (~2 minutes)

## Step 2: Get Project Credentials

1. In your project dashboard, go to **Settings** → **API**
2. Copy the following values:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
3. Update your `.env` file in the Flutter project:
   ```
   SUPABASE_URL=your_project_url
   SUPABASE_ANON_KEY=your_anon_key
   ```

## Step 3: Run Database Migrations

You can run the SQL scripts either through the Supabase Dashboard or using the Supabase CLI.

### Option A: Using Supabase Dashboard (Recommended for beginners)

1. In your project dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the contents of `supabase/migrations/20250107_create_tables.sql`
4. Paste into the query editor
5. Click **Run** (bottom right)
6. Repeat steps 2-5 for `supabase/migrations/20250107_create_storage.sql`

### Option B: Using Supabase CLI

1. Install Supabase CLI:
   ```bash
   npm install -g supabase
   ```

2. Login to Supabase:
   ```bash
   supabase login
   ```

3. Link your project:
   ```bash
   supabase link --project-ref your_project_ref
   ```

4. Run migrations:
   ```bash
   supabase db push
   ```

## Step 4: Verify Database Setup

1. Go to **Database** → **Tables** in your Supabase Dashboard
2. You should see three tables:
   - `pdf_documents`
   - `questions`
   - `quiz_attempts`
3. Go to **Storage** → **Buckets**
4. You should see a bucket named `pdfs`

## Step 5: Deploy Edge Function (Using Supabase Dashboard Only)

Edge Functions are serverless functions that run in the cloud. This function will download PDFs, extract text, and use OpenAI to generate quiz questions. Here's the detailed step-by-step process:

### 5.1: Navigate to Edge Functions

1. In your Supabase project dashboard (the main page after logging in)
2. Look at the **left sidebar menu**
3. Scroll down and click on **Edge Functions** (it has a lightning bolt icon ⚡)
4. You'll see a page that says "No functions yet" or shows existing functions

### 5.2: Create New Function

1. Click the **"Create a new function"** button (or **"New Edge Function"** or **"Deploy a new function"**)
2. You'll see a code editor with some template code

### 5.3: Name Your Function

1. At the top of the editor, you'll see a field labeled **"Function Name"** or similar
2. **IMPORTANT**: Type exactly `process-pdf` (no spaces, lowercase, with the hyphen)
   - This name is critical - the Flutter app will call this exact name
   - Don't change it or the app won't work

### 5.4: Add Your Function Code

1. In the **code editor area** (big text box with code), you'll see template code
2. **Select ALL the template code** and delete it (Ctrl+A, then Delete)
3. Now open the file from your project: `supabase/functions/process-pdf/index.ts`
4. **Copy ALL the code** from that file (Ctrl+A to select all, Ctrl+C to copy)
5. **Paste** it into the Supabase dashboard editor (Ctrl+V)
6. The editor should now show about 300+ lines of TypeScript code

### 5.5: Deploy the Function

1. Look for a **"Deploy"** button (usually bottom right or top right of the editor)
2. Click **Deploy**
3. Wait 20-60 seconds - you'll see a loading indicator
4. You should see a success message like "Function deployed successfully"
5. The function name `process-pdf` should now appear in your functions list

### 5.6: Configure the OpenAI Secret

The function needs your OpenAI API key to work, but we store it securely as a "secret":

1. Still in the **Edge Functions** section, look for:
   - A **"Secrets"** tab or button, OR
   - A **"Manage secrets"** link, OR
   - **"Edge Function Secrets"** in the left sidebar under Edge Functions
2. Click on it to go to the secrets management page
3. Click **"Add new secret"** or **"New secret"** button
4. Fill in the form:
   - **Name field**: Type exactly `OPENAI_API_KEY` (all caps, with underscores)
   - **Value field**: Paste your OpenAI API key (it looks like `sk-proj-xxxxx...`)
5. Click **"Save"** or **"Add"** or **"Create secret"**
6. You should see the secret listed (the value will be hidden for security)

### 5.7: Verify Everything is Set Up

1. Go back to **Edge Functions** in the left sidebar
2. You should see:
   - Function name: `process-pdf`
   - Status: Green dot or "Active" or "Deployed"
   - A URL endpoint (something like `https://xxxxx.supabase.co/functions/v1/process-pdf`)
3. Click on the function name to see:
   - **Logs** - execution history (will be empty for now)
   - **Details** - function info
   - **Secrets** - should show 1 secret configured

### Important Notes:

- ✅ **Function name must be**: `process-pdf` (exactly)
- ✅ **Secret name must be**: `OPENAI_API_KEY` (exactly)
- ⚠️ **Never share** your OpenAI API key publicly
- 📝 **Check logs** here if the function has errors later
- 🔄 **To update**: Just paste new code and click Deploy again

### What This Function Does:

When you upload a PDF from the Flutter app, this function will:
1. Download the PDF from storage
2. Extract the text from the PDF
3. Send the text to OpenAI GPT-3.5
4. Ask OpenAI to create 10 quiz questions
5. Save the questions to your database
6. Update the status to "completed"

### Alternative: Using Supabase CLI (Optional - Skip if using Dashboard)

If you prefer using the command line later:

```bash
supabase functions deploy process-pdf
supabase secrets set OPENAI_API_KEY=your_openai_api_key_here
```

## Step 6: Get OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com)
2. Sign up or log in
3. Go to **API Keys** section
4. Click **Create new secret key**
5. Copy the key (save it securely - you won't see it again)
6. Add it as a Supabase secret (see Step 5)

## Step 7: Test the Setup

### Test Database Connection

Run this SQL query in the SQL Editor to verify tables are working:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public';
```

You should see `pdf_documents`, `questions`, and `quiz_attempts`.

### Test Storage Bucket

1. Go to **Storage** → **pdfs** bucket
2. Try uploading a test PDF file
3. Verify you can see and download it

### Test Edge Function

You can test the Edge Function after uploading a PDF from the Flutter app, or test it manually:

1. Go to **Edge Functions** → **process-pdf**
2. Click **Invoke function**
3. Use test payload:
   ```json
   {
     "documentId": "test-uuid-here"
   }
   ```

(Note: This will fail without a real document, but it verifies the function is deployed)

## Step 8: Enable Email Authentication

1. Go to **Authentication** → **Settings** → **Email Auth**
2. Make sure **Enable Email Signup** is ON
3. Configure email templates (optional):
   - Go to **Authentication** → **Email Templates**
   - Customize confirmation and recovery emails

## Step 9: Configure Row Level Security (Already Done)

The SQL migrations already set up RLS policies. Verify they're active:

1. Go to **Database** → **Tables**
2. Click on `pdf_documents`
3. Click **Policies** tab
4. You should see policies like "Users can view their own documents"

## Troubleshooting

### Common Issues

1. **"relation does not exist" errors**
   - Make sure migrations ran successfully
   - Check the SQL Editor for error messages

2. **Storage upload fails**
   - Verify the `pdfs` bucket exists
   - Check storage policies are applied
   - Ensure file size is under 50MB

3. **Edge Function timeout**
   - Check function logs in Dashboard → Edge Functions → Logs
   - Verify OpenAI API key is set correctly
   - Ensure PDF is not too large (causes long processing time)

4. **OpenAI API errors**
   - Verify API key is valid
   - Check you have credits in your OpenAI account
   - Review OpenAI usage limits

### Viewing Logs

- **Database Logs**: Dashboard → Database → Logs
- **Storage Logs**: Dashboard → Storage → Logs
- **Edge Function Logs**: Dashboard → Edge Functions → Select function → Logs

## Cost Considerations

### Supabase Free Tier Limits
- 500MB database storage
- 1GB file storage
- 2GB bandwidth
- 500K Edge Function invocations/month

### OpenAI Costs (GPT-3.5 Turbo)
- Input: $0.50 per 1M tokens
- Output: $1.50 per 1M tokens
- Estimated: $0.01-$0.05 per PDF processed

## Security Checklist

- [x] RLS policies enabled on all tables
- [x] Storage bucket has security policies
- [x] Email confirmation enabled (optional)
- [ ] Configure custom SMTP (optional, for production)
- [ ] Set up proper error monitoring
- [ ] Review and test all policies

## Next Steps

1. Test the Flutter app with your Supabase backend
2. Upload a test PDF and verify questions are generated
3. Monitor Edge Function logs for errors
4. Optimize OpenAI prompts if needed
5. Configure production settings before launch

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase Edge Functions Guide](https://supabase.com/docs/guides/functions)
- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Row Level Security Guide](https://supabase.com/docs/guides/auth/row-level-security)

## Support

If you encounter issues:
1. Check Supabase logs in the dashboard
2. Review Edge Function logs for errors
3. Test database queries in SQL Editor
4. Verify environment variables are set correctly
