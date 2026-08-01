CREATE POLICY "profile_files_read" ON storage.objects FOR SELECT USING (bucket_id = 'profile-files');
CREATE POLICY "profile_files_insert" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'profile-files');
CREATE POLICY "profile_files_update" ON storage.objects FOR UPDATE USING (bucket_id = 'profile-files') WITH CHECK (bucket_id = 'profile-files');
CREATE POLICY "profile_files_delete" ON storage.objects FOR DELETE USING (bucket_id = 'profile-files');