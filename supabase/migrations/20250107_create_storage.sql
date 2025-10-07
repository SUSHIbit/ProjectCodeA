-- Create storage bucket for PDFs
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'pdfs',
    'pdfs',
    false,
    52428800, -- 50MB in bytes
    ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies for pdfs bucket

-- Allow users to upload PDFs to their own folder
CREATE POLICY "Users can upload their own PDFs"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'pdfs' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow users to view their own PDFs
CREATE POLICY "Users can view their own PDFs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'pdfs' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow users to delete their own PDFs
CREATE POLICY "Users can delete their own PDFs"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'pdfs' AND
        auth.uid()::text = (storage.foldername(name))[1]
    );

-- Allow service role (Edge Functions) to read all PDFs for processing
CREATE POLICY "Service role can read all PDFs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'pdfs' AND
        auth.role() = 'service_role'
    );
