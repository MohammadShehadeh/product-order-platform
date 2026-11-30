const money = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
});

const dateTime = new Intl.DateTimeFormat('en-US', {
	dateStyle: 'medium',
	timeStyle: 'short',
});

export const formatCents = (cents: number) => money.format(cents / 100);
export const formatDateTime = (value: Date) => dateTime.format(value);
