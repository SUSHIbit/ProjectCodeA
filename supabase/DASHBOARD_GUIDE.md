# Visual Guide: Setting Up Supabase Using Dashboard Only

This guide walks you through the **entire setup using only the Supabase website** - no command line needed!

## 📋 What You'll Need Before Starting

1. ✅ A Supabase account (sign up at https://supabase.com)
2. ✅ An OpenAI account with API key (sign up at https://platform.openai.com)
3. ✅ The project files from this folder

---

## 🚀 Complete Setup Steps

### Step 1: Create Your Supabase Project

**Where**: https://app.supabase.com

1. Click **"New Project"** button
2. Fill in:
   - **Name**: `pdf-mcq-generator` (or anything you want)
   - **Database Password**: Create a strong password (SAVE THIS!)
   - **Region**: Choose closest to you (e.g., "us-east-1", "eu-west-1")
   - **Pricing Plan**: Free (or choose paid if you prefer)
3. Click **"Create new project"**
4. ⏳ Wait 2-3 minutes for setup to complete

---

### Step 2: Save Your Project Credentials

**Where**: Your project → Settings (⚙️ icon in sidebar) → API

1. Click **Settings** in the left sidebar (gear icon at bottom)
2. Click **API** under "Project Settings"
3. You'll see two important values:

   **Copy these values:**
   - 📋 **Project URL**: Something like `https://abcdefgh.supabase.co`
   - 📋 **anon public key**: Long string starting with `eyJ...`

4. Open your project's `.env` file
5. Update it with your values:
   ```
   SUPABASE_URL=https://your-project-url.supabase.co
   SUPABASE_ANON_KEY=eyJ...your-long-key-here...
   ```
6. Save the `.env` file

---

### Step 3: Create Database Tables

**Where**: Your project → SQL Editor

#### 3.1: Open SQL Editor
1. Click **SQL Editor** in the left sidebar (looks like a document icon 📄)
2. Click **"New query"** button

#### 3.2: Run First Migration (Tables)
1. Open the file: `supabase/migrations/20250107_create_tables.sql`
2. Copy **ALL the code** from that file
3. Paste it into the SQL query editor in Supabase
4. Click **"Run"** button (bottom right corner)
5. ✅ You should see "Success. No rows returned" (this is good!)

#### 3.3: Run Second Migration (Storage)
1. Click **"New query"** again
2. Open the file: `supabase/migrations/20250107_create_storage.sql`
3. Copy ALL the code from that file
4. Paste it into the SQL query editor
5. Click **"Run"** button
6. ✅ You should see "Success"

---

### Step 4: Verify Database Setup

**Where**: Your project → Database → Tables

1. Click **Database** in the left sidebar (🗄️ icon)
2. Click **Tables** tab
3. ✅ **Check you see these 3 tables:**
   - `pdf_documents`
   - `questions`
   - `quiz_attempts`

**Check Storage:**
1. Click **Storage** in the left sidebar (📦 icon)
2. Click **Buckets** tab
3. ✅ **Check you see:** `pdfs` bucket

If you see all these, great! ✅ Database setup is complete.

---

### Step 5: Deploy the Edge Function

**Where**: Your project → Edge Functions

This is the **most important step** - the Edge Function processes PDFs and generates quiz questions.

#### 5.1: Navigate to Edge Functions
1. Click **Edge Functions** in the left sidebar (⚡ lightning bolt icon)
2. You'll see "No functions deployed yet" or similar

#### 5.2: Create the Function
1. Click **"Create a new function"** or **"Deploy a new function"**
2. A code editor will open

#### 5.3: Set Function Name
1. Look for the **"Function Name"** field at the top
2. Type: `process-pdf` (EXACTLY this - lowercase, with hyphen)
3. ⚠️ **Critical**: This name must be exact or the app won't work

#### 5.4: Add the Code
1. You'll see some template code in the editor
2. **Select ALL of it** (Ctrl+A or Cmd+A) and **delete it**
3. Open your file: `supabase/functions/process-pdf/index.ts`
4. **Copy ALL the code** from that file (Ctrl+A, then Ctrl+C)
5. **Paste it** into the Supabase editor (Ctrl+V)
6. You should now see ~300 lines of TypeScript code

#### 5.5: Deploy
1. Click the **"Deploy"** button (usually bottom-right or top-right)
2. ⏳ Wait 20-60 seconds
3. ✅ You should see "Successfully deployed" message
4. The function `process-pdf` should now appear in your functions list

---

### Step 6: Add OpenAI API Key as Secret

**Where**: Edge Functions → Secrets

The Edge Function needs your OpenAI API key to generate questions.

#### 6.1: Get Your OpenAI API Key First

If you don't have one yet:
1. Go to https://platform.openai.com
2. Sign in or create account
3. Click your profile (top right) → **"View API keys"** or go to https://platform.openai.com/api-keys
4. Click **"Create new secret key"**
5. Give it a name like "PDF MCQ Generator"
6. Click **"Create secret key"**
7. 📋 **Copy the key** (starts with `sk-proj-...` or `sk-...`)
8. ⚠️ **Save it somewhere safe** - you won't see it again!

#### 6.2: Add Secret to Supabase

1. In Supabase, stay in **Edge Functions** section
2. Look for one of these:
   - **"Secrets"** tab
   - **"Manage secrets"** button
   - **"Edge Function Secrets"** in the left sidebar
3. Click on it
4. Click **"Add new secret"** or **"New secret"**
5. Fill in the form:
   - **Name**: `OPENAI_API_KEY` (EXACTLY this - all caps)
   - **Value**: Paste your OpenAI key (the `sk-...` key you copied)
6. Click **"Save"** or **"Add secret"**
7. ✅ You should see the secret in the list (value will be hidden)

---

### Step 7: Verify Everything

**Where**: Various places

#### Check Edge Function:
1. Go to **Edge Functions** in sidebar
2. ✅ You should see:
   - Function name: `process-pdf`
   - Status: Green/Active/Deployed
   - URL: `https://yourproject.supabase.co/functions/v1/process-pdf`

#### Check Secrets:
1. Click on the `process-pdf` function
2. Look for **Secrets** tab or section
3. ✅ You should see: 1 secret configured

#### Quick Test:
1. Go to **SQL Editor**
2. Click **"New query"**
3. Paste this:
   ```sql
   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
   ```
4. Click **Run**
5. ✅ You should see: `pdf_documents`, `questions`, `quiz_attempts`

---

### Step 8: Enable Authentication

**Where**: Your project → Authentication

1. Click **Authentication** in the left sidebar (👤 icon)
2. Click **Settings** (or **Providers**)
3. Find **"Email"** provider
4. Make sure **"Enable Email Signup"** is **ON** (toggle should be green)
5. ✅ Authentication is ready!

Optional (for production):
- Disable **"Confirm email"** for testing (you can enable later)
- Customize email templates in **Email Templates** section

---

## 🎉 Setup Complete!

You've successfully set up:
- ✅ Database with 3 tables
- ✅ Storage bucket for PDFs
- ✅ Edge Function for processing PDFs
- ✅ OpenAI integration
- ✅ Email authentication

## 📱 Next Steps

1. **Run your Flutter app** to test everything
2. **Sign up** with a test email/password
3. **Upload a PDF** and watch it generate questions!
4. **Monitor logs** in Edge Functions → process-pdf → Logs

---

## 🐛 Troubleshooting

### Problem: "No tables found"
**Solution**: Re-run the SQL migrations in Step 3

### Problem: "Function not found"
**Solution**:
- Check function name is exactly `process-pdf`
- Make sure it shows as "Deployed" (green status)

### Problem: "OpenAI API error"
**Solution**:
- Verify secret name is exactly `OPENAI_API_KEY`
- Check your OpenAI key is valid at https://platform.openai.com/api-keys
- Make sure you have credits in your OpenAI account

### Problem: "Storage upload failed"
**Solution**:
- Check the `pdfs` bucket exists
- Verify storage migration ran successfully
- Try uploading a small PDF first (< 5MB)

---

## 💡 Helpful Tips

1. **Always check logs** when something doesn't work:
   - Database logs: Database → Logs
   - Function logs: Edge Functions → process-pdf → Logs
   - Storage logs: Storage → Logs

2. **Test incrementally**:
   - First test: Sign up/login
   - Second test: Upload a small PDF
   - Third test: Check if questions appear

3. **Monitor costs**:
   - Supabase: Dashboard → Settings → Usage
   - OpenAI: https://platform.openai.com/usage

4. **Free tier limits**:
   - Supabase: 500MB database, 1GB storage, 500K function calls/month
   - OpenAI: Pay-as-you-go (~$0.01-0.05 per PDF)

---

## 📚 Quick Reference

**Important URLs:**
- Supabase Dashboard: https://app.supabase.com
- OpenAI API Keys: https://platform.openai.com/api-keys
- Supabase Docs: https://supabase.com/docs

**Important Names (must be exact):**
- Function name: `process-pdf`
- Secret name: `OPENAI_API_KEY`
- Storage bucket: `pdfs`

**Your Project Files:**
- Tables SQL: `supabase/migrations/20250107_create_tables.sql`
- Storage SQL: `supabase/migrations/20250107_create_storage.sql`
- Edge Function: `supabase/functions/process-pdf/index.ts`
- Environment: `.env` (in project root)

---

**Need help?** Check the main SETUP.md file or the troubleshooting section above!
