import { Link } from 'react-router';
import { Home, Search } from 'lucide-react';
import { Button } from '../components/ui/button';

export const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] p-6">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-[#2563EB]">404</h1>
          <h2 className="text-3xl font-bold text-[#1F2937] mt-4 mb-2">Page Not Found</h2>
          <p className="text-[#6B7280]">
            Sorry, we couldn't find the page you're looking for. It might have been moved or deleted.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild className="bg-[#2563EB] hover:bg-[#1E40AF]">
            <Link to="/">
              <Home className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/complaints">
              <Search className="w-4 h-4 mr-2" />
              View Complaints
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
};
