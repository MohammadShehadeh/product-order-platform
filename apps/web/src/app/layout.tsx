import type { Metadata } from 'next';
import './globals.css';
import { JetBrains_Mono, Geist } from 'next/font/google';
import Link from 'next/link';
import { QueryProvider } from '@/components/query-provider';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

const jetbrainsMono = JetBrains_Mono({
	subsets: ['latin'],
	variable: '--font-mono',
});

const NAV_LINKS = [
	{ href: '/products', label: 'Products' },
	{ href: '/orders', label: 'Orders' },
] as const;

export const metadata: Metadata = {
	title: { template: '%s · Order Admin', default: 'Order Admin' },
	description: 'Minimal admin UI for the products and orders services.',
};

interface RootLayoutProps {
	children: React.ReactNode;
}

const RootLayout = ({ children }: RootLayoutProps) => (
	<html
		lang='en'
		className={cn(jetbrainsMono.variable, 'font-sans', geist.variable)}
	>
		<body>
			<header className='border-b'>
				<nav className='mx-auto flex max-w-6xl items-center gap-6 px-6 py-3 text-sm'>
					<span className='font-semibold'>Order Admin</span>
					{NAV_LINKS.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							className='text-muted-foreground hover:text-foreground focus-visible:text-foreground'
						>
							{link.label}
						</Link>
					))}
				</nav>
			</header>
			<main className='mx-auto max-w-6xl px-6 py-8'>
				<QueryProvider>{children}</QueryProvider>
			</main>
			<Toaster />
		</body>
	</html>
);

export default RootLayout;
