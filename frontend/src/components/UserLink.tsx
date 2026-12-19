import { Link } from 'react-router-dom';

interface UserLinkProps {
  id?: string | null;
  username?: string | null;
  className?: string;
}

// A username that links to the user's public profile, or plain text when there's no id
export const UserLink = ({ id, username, className }: UserLinkProps) => {
  if (!username) return null;
  if (!id) return <span className={className}>{username}</span>;
  return (
    <Link to={`/users/${id}`} className={`hover:underline ${className ?? ''}`.trim()}>
      {username}
    </Link>
  );
};

// Submissions from the API carry the submitter as { id, username, ... };
// older local data only has submitterName
export const submitterOf = (submission: {
  submitter?: unknown;
  submitterName?: string;
}): { id?: string; username?: string } => {
  const { submitter } = submission;
  if (submitter && typeof submitter === 'object') {
    const { id, _id, username } = submitter as { id?: string; _id?: string; username?: string };
    return { id: id ?? _id, username };
  }
  return { username: submission.submitterName };
};
