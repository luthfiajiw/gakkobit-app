import CreditCard from '@lucide/svelte/icons/credit-card';
import Landmark from '@lucide/svelte/icons/landmark';
import QrCode from '@lucide/svelte/icons/qr-code';
import Store from '@lucide/svelte/icons/store';
import type {
	PaymentMethod,
	VirtualAccountBank
} from '../../domain/entities/landing-pricing-payment.entity';

export const PAYMENT_METHODS = [
	{
		id: 'va',
		title: 'Virtual Account',
		description: 'Transfer lewat aplikasi bank atau ATM',
		icon: Landmark
	},
	{
		id: 'qris',
		title: 'QRIS & dompet digital',
		description: 'GoPay, OVO, DANA, ShopeePay, LinkAja, atau aplikasi bank',
		icon: QrCode
	},
	{
		id: 'card',
		title: 'Kartu kredit atau debit',
		description: 'Visa, Mastercard, JCB, atau American Express',
		icon: CreditCard
	},
	{
		id: 'retail',
		title: 'Gerai retail',
		description: 'Indomaret, Alfamart, Alfamidi, atau Pos Indonesia',
		icon: Store
	}
] satisfies (PaymentMethod & { icon: typeof Landmark })[];

export const VA_BANKS: VirtualAccountBank[] = ['BCA', 'Mandiri', 'BRI', 'BNI'];
