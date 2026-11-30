'use client';

import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ErrorPageProps {
	reset: () => void;
}

const ErrorPage = ({ reset }: ErrorPageProps) => (
	<Alert variant='destructive'>
		<CircleAlertIcon />
		<AlertTitle>Could not load this page</AlertTitle>
		<AlertDescription>
			<p>A service may be down. Check that it is running, then try again.</p>
			<Button variant='outline' className='mt-2' onClick={reset}>
				Try again
			</Button>
		</AlertDescription>
	</Alert>
);

export default ErrorPage;
