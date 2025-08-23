import { useState, useEffect } from 'react';
import supabase from '../supabaseClient'; // แก้ไขพาธที่นี่

export default function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      if (user) {
        const { data: adminData } = await supabase
          .from('Admin')
          .select('email')
          .eq('email', user.email)
          .single();

        if (adminData) {
          setIsAdmin(true);
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, []);

  return { isAdmin, loading, user };
}