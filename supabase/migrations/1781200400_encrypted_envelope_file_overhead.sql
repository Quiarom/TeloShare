-- AES-GCM link-encryption envelopes add 32 bytes: 4-byte magic, 12-byte IV, 16-byte tag.
-- Keep the product limit at 50 MB of plaintext while allowing that envelope overhead.
update storage.buckets
set file_size_limit = 52428832
where id = 'drops';
