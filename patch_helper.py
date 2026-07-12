import sys
import re

with open('src/app/helper/page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add useRouter and Supabase auth imports
import_target = "import { useSharedState } from '@/hooks/useSharedState';"
import_replacement = import_target + "\nimport { supabase, setSupabaseToken } from '@/lib/supabase';\nimport { useRouter } from 'next/navigation';"
content = content.replace(import_target, import_replacement)

# 2. Add auth and helper selection state
wizard_target = "export default function HelperApp() {"
wizard_replacement = """export default function HelperApp() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [availableHelpers, setAvailableHelpers] = useState<any[]>([]);
  const [isSelectingHelper, setIsSelectingHelper] = useState(false);

  useEffect(() => {
    const initAuth = async () => {
      const customToken = localStorage.getItem('supabase_custom_token');
      if (customToken) {
        await setSupabaseToken(customToken);
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          // Check if this user exists in helpers table
          const { data: helperData } = await supabase.from('helpers').select('id, name').eq('id', user.id).single();
          if (helperData) {
            setCurrentUser(user);
            fetchInitialData();
            return;
          }
        }
      }
      
      // If no valid helper token, fetch helpers and show selection UI
      const { data: allHelpers } = await supabase.from('helpers').select('*');
      if (allHelpers) setAvailableHelpers(allHelpers);
      setIsSelectingHelper(true);
    };
    initAuth();
  }, []);

  const handleSelectHelper = async (helperId: string) => {
    try {
      const res = await fetch('/api/auth/mock-helper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ helperId })
      });
      const { token } = await res.json();
      if (token) {
        localStorage.setItem('supabase_custom_token', token);
        await setSupabaseToken(token);
        const { data: { user } } = await supabase.auth.getUser();
        setCurrentUser(user);
        setIsSelectingHelper(false);
        fetchInitialData();
      }
    } catch (e) {
      console.error(e);
      alert('Login failed');
    }
  };

  const fetchInitialData = async () => {
    const { data: bookingsData } = await supabase.from('bookings').select('*, user:users(*)').order('created_at', { ascending: false });
"""

# We need to replace the original fetchInitialData and useEffect with ours.
# But `fetchInitialData` is inside useEffect. Let's find exactly how it looks.
