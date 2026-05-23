import { createClient } from '@supabase/supabase-js';


// Initialize database client
const supabaseUrl = 'https://ljbpatvgppclyngdutdu.databasepad.com';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IjFhZGMyNzQ5LTRkNjUtNDY0NS04ZTY2LTA0MGIzMmQ2ZTEzMSJ9.eyJwcm9qZWN0SWQiOiJsamJwYXR2Z3BwY2x5bmdkdXRkdSIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzc5NTMyNzMwLCJleHAiOjIwOTQ4OTI3MzAsImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.qeRsGRdWR5V-95UZHLSHmfSYHQsfSFtrdPvom3yKVWQ';
const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };