import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://plbzttdamhkttwbpwknu.supabase.co'  // ใส่ URL ของคุณ
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsYnp0dGRhbWhrdHR3YnB3a251Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQzMTgyODQsImV4cCI6MjA2OTg5NDI4NH0.2KX8SZV943i3pCmYD6XB9CtEJ4O7nUFDYqoL-ZOtklw'                  // ใส่ public anon key ของคุณ

const supabase = createClient(supabaseUrl, supabaseKey)

export default supabase
