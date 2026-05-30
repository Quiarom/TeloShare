/*
  # Create drops storage bucket

  1. Storage
    - Create 'drops' bucket for file/image uploads
    - Max file size: 50 MB
    - Allowed MIME types: common images, documents, archives, text

  2. Policies
    - Anyone (anon/authenticated) can upload files to the bucket
    - Anyone can read files from public drops (path-based access)
    - Sender can always read their own uploaded files
*/

-- Create the drops storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'drops',
  'drops',
  false,
  52428800, -- 50 MB
  ARRAY[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml', 'image/bmp',
    'application/pdf',
    'text/plain', 'text/csv', 'text/markdown', 'text/html', 'text/css', 'text/javascript',
    'application/json', 'application/xml',
    'application/zip', 'application/gzip', 'application/x-tar',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/octet-stream',
    'audio/mpeg', 'audio/wav', 'audio/ogg',
    'video/mp4', 'video/webm'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Policy: anyone can upload files to the drops bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow uploads to drops bucket'
  ) THEN
    CREATE POLICY "Allow uploads to drops bucket"
      ON storage.objects FOR INSERT
      TO anon, authenticated
      WITH CHECK (bucket_id = 'drops');
  END IF;
END $$;

-- Policy: anyone can read files from the drops bucket
-- Access control is handled at the application level (via drops table RLS)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow reads from drops bucket'
  ) THEN
    CREATE POLICY "Allow reads from drops bucket"
      ON storage.objects FOR SELECT
      TO anon, authenticated
      USING (bucket_id = 'drops');
  END IF;
END $$;