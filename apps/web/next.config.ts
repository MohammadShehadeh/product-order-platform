import { env } from '@/env';
import { join } from 'node:path';

const productsUrl = env.PRODUCTS_SERVICE_URL;
const ordersUrl = env.ORDERS_SERVICE_URL;

/** @type {import('next').NextConfig} */
const nextConfig = {
	output: 'standalone',
	outputFileTracingRoot: join(import.meta.dirname, '../../'),
	// On Vercel, vercel.json routes /api to the services before Next.js runs.
	// Elsewhere (pnpm dev, Docker) Next.js proxies the browser's /api calls.
	rewrites: async () =>
		env.VERCEL
			? []
			: [
					{
						source: '/api/products/:path*',
						destination: `${productsUrl}/api/products/:path*`,
					},
					{
						source: '/api/orders/:path*',
						destination: `${ordersUrl}/api/orders/:path*`,
					},
				],
};

export default nextConfig;
