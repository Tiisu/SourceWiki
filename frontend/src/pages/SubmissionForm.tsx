import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth-context';
import { SubmissionFormContent } from '../components/SubmissionFormContent';

export const SubmissionForm: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    // Verifiers and admins cannot submit sources
    if (user && (user.role === 'verifier' || user.role === 'admin')) {
      navigate('/admin', { replace: true });
      return;
    }

    // When accessing /submit directly, go back and open modal
    // This creates the modal overlay effect
    const previousPath = (location.state as any)?.from || '/directory';
    navigate(previousPath, { replace: true, state: { openSubmissionModal: true } });
  }, [navigate, location, user]);

  // This component redirects immediately, so we return null
  return null;
};
