// lib/api/types.ts
export type Role = "ADMIN" | "STAFF" | "CUSTOMER";

export type SessionUser = {
	id?: number;
	fullName: string;
	email: string;
	role: Role;
	username?: string;
	enabled?: boolean;
	roles?: Role[];
};

export type LoginRequest = { email: string; password: string };

export type AuthTokens = {
	accessToken: string;
	refreshToken: string;
	tokenType: string;
};

export type LoginResponse = AuthTokens & {
	user: SessionUser;
};

export type MeResponse = {
	id: string;
	username: string;
	email: string;
	enabled: boolean;
	roles: string[];
};

export type DashboardSummary = {
	users: number;
	vehicles: number;
	activeBookings: number;
	// Contagens para a tendência das caixas: últimos 30 dias vs. 30 anteriores.
	newUsers30d: number;
	newUsersPrev30d: number;
	newBookings30d: number;
	newBookingsPrev30d: number;
	unreadRecipients: number;
	totalIncome: number;
	dailyIncome: number;
	weeklyIncome: number;
	monthlyIncome: number;
	pendingIncome: number;
	/** Expiradas: caíram sem nunca serem pagas (valor que não entrou). */
	cancelledIncome?: number;
	cancelledCount?: number;
	/** Canceladas: pagas e depois canceladas (estorno feito ou por fazer). */
	cancelledPaidIncome?: number;
	cancelledPaidCount?: number;
	monthlyRevenue: Record<string, number>;
	revenueByStatus: Record<string, number>;
};

// Traduções EN/FR do texto mostrado no site: {"en": {campo: texto}, "fr": {...}}.
// O PT está nos campos normais (ver lib/i18n/translate.ts).
export type Translations = Partial<Record<"en" | "fr", Record<string, string>>>;

// Local de levantamento/devolução (Operações → Locais no dashboard).
export type RentalLocation = {
	translations?: Translations;
	id: number;
	name: string;
	address: string | null;
	active: boolean;
	sortOrder: number;
};

/** Local dos Destinos (Conteúdo → Destinos): Tarrafal, Cidade Velha… */
export type DestinationPlace = {
	translations?: Translations;
	id: number;
	name: string;
	travelTime: string | null;
	active: boolean;
	sortOrder: number;
	imageCount: number;
};

/** Avaliações dos clientes (testemunhos) — só as APPROVED aparecem no site. */
export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export type PublicReview = {
	id: number;
	rating: number;
	comment: string;
	displayName: string;
	city: string | null;
	vehicle: string | null;
	locale: string;
	createdAt: string;
};

export type PublicReviews = { average: number; count: number; items: PublicReview[] };

export type MyReview = {
	id: number;
	bookingId: number;
	rating: number;
	comment: string;
	displayName: string;
	city: string | null;
	status: ReviewStatus;
	createdAt: string;
};

export type AdminReview = MyReview & {
	locale: string;
	customerEmail: string | null;
	customerName: string | null;
	vehicle: string | null;
	moderatedAt: string | null;
};

/** Tema de cores do site público (Definições → Aparência); cores em lib/theme/tokens.ts. */
export type SiteTheme = {
	id: number;
	name: string;
	description: string | null;
	colors: Record<string, string>;
	builtIn: boolean;
	active: boolean;
	updatedAt: string | null;
};

export type UserRow = {
	id: string; // UUID in backend
	full_name: string;
	email: string | null;
	phone?: string | null;
	is_active: boolean;
	created_at: string;
	roles?: string[];
	// Cliente "apagado" no painel: dados pessoais anonimizados, reservas mantidas.
	anonymized_at?: string | null;
	// false = ainda não abriu o link do email de confirmação (não pode reservar).
	email_verified?: boolean;
	profile_complete?: boolean;
	/** Papel sem "ROLE_" (SUPERADMIN, ADMIN, AGENT, USER ou um papel criado na página Papéis e permissões). */
	level?: string;
	role_label?: string;
	/** Nível na hierarquia (só se gerem contas de nível abaixo). */
	rank?: number;
	/** Papel com acesso ao painel. */
	is_staff?: boolean;
};

/** Pedido de um Superadmin para desativar ou rebaixar outro (7 dias de período probatório). */
export type StaffRequest = {
	id: number;
	action: "DEACTIVATE" | "DEMOTE";
	new_level: string | null;
	new_level_label: string | null;
	target_id: string;
	target_name: string;
	target_email: string;
	requested_by_id: string;
	requested_by_name: string;
	reason: string;
	status: "PENDING" | "CONTESTED" | "APPLIED" | "KEPT" | "CANCELLED";
	contest_note: string | null;
	created_at: string;
	deadline_at: string;
	resolved_at: string | null;
	resolution: string | null;
	votes_apply: number;
	votes_keep: number;
	voters: number;
	my_vote: "DEACTIVATE" | "KEEP" | null;
	can_accept: boolean;
	can_contest: boolean;
	can_vote: boolean;
	can_cancel: boolean;
};

export type VehicleRow = {
	id: number;
	title: string;
	rent_per_day: number | null;
	rent_currency: string | null;
	created_at: string;
};

/** Painel > Ocupação da frota (GET /dashboard/fleet-occupancy). */
export type VehicleOccupancy = {
	vehicle_id: number;
	name: string;
	license_plate: string | null;
	image_url: string | null;
	status: string;
	rented_days: number;
	occupancy_percent: number;
	revenue: number;
	bookings: number;
	rented_now: boolean;
	last_return_at: string | null;
	/** null = nunca alugada. */
	idle_days: number | null;
	next_start_at: string | null;
};

export type FleetOccupancy = {
	days: number;
	from: string;
	to: string;
	occupancy_percent: number;
	revenue: number;
	vehicles: VehicleOccupancy[];
};

export type BookingRow = {
	id: number;
	vehicle_id: number;
	customer_name: string;
	vehicle_title: string;
	status: "PENDENTE" | "APROVADA" | "PAGA" | "EM_CURSO" | "CONCLUÍDA" | "CANCELADA";
	payment_status?: "PENDING" | "SUCCESS" | "FAILED" | "CANCELLED";
	merchant_ref?: string;
	start_at: string;
	end_at: string;
	grand_total: number;
	created_at: string;
	has_extra_driver?: boolean;
	voucher_code?: string | null;
	discount_percent?: number | null;
	pickup_location?: string | null;
	return_location?: string | null;
	subtotal?: number;
	iva_rate?: number;
	iva_amount?: number;
	picked_up_at?: string | null;
	returned_at?: string | null;
	has_license_photo?: boolean;
	/** Reserva por pagar: hora a que o servidor a cancela automaticamente. */
	expires_at?: string | null;
	/** A partir de quando se pode marcar "Pegou" (início do dia reservado, hora de Cabo Verde). */
	pickup_from?: string | null;
	/** "Pegou" disponível agora: paga e já no dia do levantamento (a API confirma). */
	can_pick_up?: boolean;
	/** "Devolveu" disponível agora: em curso e levantada. */
	can_return?: boolean;
	/** Extensão de aluguer: id da reserva original que esta prolonga. */
	extends_booking_id?: number | null;
	/** Na reserva original: fim efetivo do aluguer, com as extensões não canceladas. */
	rental_end_at?: string | null;
	/** Na reserva original: as suas extensões. */
	extension_ids?: number[];
	/** O cliente pode pedir uma extensão agora (paga/em curso, sem extensão por pagar). */
	can_extend?: boolean;
	/** "LATE_FEE" = cobrança de um atraso na devolução da reserva extends_booking_id; null = reserva/extensão. */
	charge_type?: string | null;
	/** Na reserva original: minutos de atraso na devolução (até agora, se ainda em curso). */
	late_minutes?: number;
	/** Valor a cobrar por esse atraso (períodos de 24 h, 2 h de tolerância, sem mínimo). */
	late_fee?: number;
	/** Cobrança do atraso já registada no "Devolveu". */
	late_fee_booking_id?: number | null;
	/** Reserva paga cancelada pela equipa: PENDING (estorno por fazer), DONE (estornada), NONE (sem reembolso). */
	refund_status?: "PENDING" | "DONE" | "NONE" | null;
	/** Valor a devolver / devolvido. */
	refund_amount?: number | null;
};

/** Antes de cancelar uma reserva paga (GET /dashboard/bookings/{id}/refund-quote). */
export type RefundQuote = {
	bookingId: number;
	status: string;
	cancellable: boolean;
	blockReason?: string | null;
	paidAmount: number;
	suggestedAmount: number;
	hoursBeforePickup: number;
	freeCancellation: boolean;
	freeCancellationUntil: string;
	pickupAt: string;
	merchantRef?: string | null;
	/** CP/TID da compra na rede vinti4 (para encontrar a transação no Portal do Comerciante). */
	sispTransaction?: string | null;
	paidOnline: boolean;
	paidExtensionIds: number[];
};

/** Reembolso de uma reserva paga cancelada (GET /dashboard/refunds). */
export type Refund = {
	id: number;
	booking_id: number;
	customer_name: string;
	customer_email?: string | null;
	vehicle_title: string;
	start_at: string;
	end_at: string;
	paid_amount: number;
	suggested_amount: number;
	amount: number;
	hours_before_pickup?: number | null;
	/** Interno: não vai para o cliente. */
	reason?: string | null;
	status: "PENDING" | "DONE" | "NONE";
	external_reference?: string | null;
	refunded_at?: string | null;
	requested_by?: string | null;
	completed_by?: string | null;
	created_at: string;
	merchant_ref?: string | null;
	sisp_transaction?: string | null;
	paid_online: boolean;
	receipt_id?: number | null;
	receipt_number?: string | null;
	credit_note_id?: number | null;
	credit_note_number?: string | null;
};

/** Orçamento de uma extensão (GET /dashboard/bookings/me/{id}/extension-quote). */
export type ExtensionQuote = {
	start: string;
	end: string;
	days: number;
	total: number;
	available: boolean;
	message?: string | null;
};

export type PagedBookings = {
	content: BookingRow[];
	page: number;
	size: number;
	total_elements: number;
	total_pages: number;
};


// Mensagens do dashboard — ver ContactMessageController
export type MessageSource = "FORM" | "EMAIL" | "REPLY" | "SYSTEM";

// Uma conversa na lista (id = 1.ª mensagem da conversa).
export type MessageThreadSummary = {
	id: number;
	name: string;
	email: string;
	subject: string | null;
	preview: string;
	source: MessageSource;
	lastDirection: "IN" | "OUT";
	lastFailed: boolean;
	count: number;
	unread: number;
	read: boolean;
	createdAt: string;
	lastAt: string;
};

export type MessageAttachment = {
	id: number;
	filename: string;
	contentType: string;
	size: number;
	// Ver AttachmentPolicy no backend: WARN pede confirmação antes de
	// descarregar; BLOCKED não tem ficheiro no servidor.
	risk: "SAFE" | "WARN" | "BLOCKED";
	blockedReason: "DANGEROUS_TYPE" | "TOO_LARGE" | null;
};

export type MessageItem = {
	id: number;
	direction: "IN" | "OUT";
	source: MessageSource;
	name: string;
	email: string;
	toEmail: string | null;
	subject: string | null;
	message: string;
	html: string | null; // já sanitizado no backend
	read: boolean;
	sentBy: string | null;
	deliveryStatus: "PENDING" | "SENT" | "FAILED" | null;
	deliveryError: string | null;
	createdAt: string;
	attachments: MessageAttachment[];
};

export type MessageThread = {
	id: number;
	name: string;
	email: string;
	subject: string | null;
	canReply: boolean;
	messages: MessageItem[];
};

// --- Full Vehicle Types ---

export type VehicleImage = {
	id?: number;
	url: string;
};

export type Vehicle = {
	translations?: Translations;
	id?: number;
	slug?: string;
	make: string;
	model: string;
	year: number;
	licensePlate: string;
	pricePerDay: number;
	available: boolean;
	status?: "ACTIVE" | "MAINTENANCE" | "ARCHIVED";
	externalFrom?: string | null; // aluguer por fora ativo (só em /dashboard/vehicles)
	externalUntil?: string | null;
	images: VehicleImage[];
	classType?: string;
	gearbox?: string;
	mileage?: string;
	maxPassengers?: number;
	fuelType?: string;
	maxLuggage?: number;
	fuelUsage?: string;
	doors?: number;
	engineCapacity?: string;
	deposit?: number;
	internalFeatures?: string[];
	externalFeatures?: string[];
	// Média das avaliações aprovadas; null até 3 clientes diferentes avaliarem.
	ratingAverage?: number | null;
	ratingCount?: number | null;
	// Maior desconto de um voucher ativo para esta viatura (faixa "Desconto de x%").
	discountPercent?: number | null;
};

export type Partner = {
	id?: number;
	name: string;
	logoUrl?: string;
	websiteUrl?: string;
	status?: "ACTIVE" | "ARCHIVED";
};

export type Post = {
	translations?: Translations;
	id?: number;
	title: string;
	slug: string;
	content: string;
	summary?: string;
	imageUrl?: string;
	author?: string;
	status: "DRAFT" | "PUBLISHED";
	createdAt?: string;
	updatedAt?: string;
	// Envio aos subscritores da newsletter (feito pelo servidor na 1.ª publicação)
	newsletterSentAt?: string | null;
	newsletterRecipients?: number | null;
};

export type GalleryItem = {
	translations?: Translations;
	id?: number;
	title?: string;
	imageUrl: string;
	category?: string;
	description?: string;
	/** Só na categoria "Destinos": local da lista Conteúdo → Destinos (placeId ao gravar). */
	placeId?: number | null;
	/** Nome, traduções e tempo de carro do local (só leitura, vêm do local). */
	place?: string | null;
	placeTranslations?: Translations | null;
	travelTime?: string | null;
	createdAt?: string;
};

export type Advertisement = {
	translations?: Translations;
	id?: number;
	title: string;
	imageUrl: string;
	linkUrl?: string;
	placement: "BANNER" | "SIDEBAR" | "POPUP";
	active: boolean;
	status?: "ACTIVE" | "ARCHIVED";
	priority: number;
	clickCount?: number;
	vehicleId?: number | null;
	vehicleTitle?: string | null;
	voucherId?: number | null;
	voucherCode?: string | null;
	createdAt?: string;
	updatedAt?: string;
};

export type Driver = {
	translations?: Translations;
	id?: number;
	name: string;
	description: string;
	imageUrl: string;
	status?: "ACTIVE" | "ARCHIVED";
};

export type Subscriber = {
	id: number;
	email: string;
	createdAt: string;
};

export type Voucher = {
	id?: number;
	code: string;
	discountPercent: number;
	scope: "ALL" | "VEHICLE" | "CLASS";
	vehicleId?: number | null;
	vehicleTitle?: string | null;
	classType?: string | null;
	active: boolean;
	maxUses?: number | null;
	usedCount?: number;
	validFrom?: string | null;
	validUntil?: string | null;
	maxUsesPerCustomer?: number | null;
	usable?: boolean;
	// Campanha por email aos subscritores (enviada pelo servidor ao criar o voucher).
	notifySubscribers?: boolean;
	newsletterSentAt?: string | null;
	newsletterRecipients?: number | null;
};

export type Invoice = {
	id: number;
	documentNumber: string;
	bookingId: number;
	vehicleTitle: string;
	customerName: string;
	customerEmail: string | null;
	customerNif: string | null;
	totalAmount: string;
	subtotal?: string | null;
	ivaRate?: string | null;
	ivaAmount?: string | null;
	createdAt: string;
	/** RECIBO | NOTA_CREDITO (reembolso de uma reserva cancelada). */
	documentType?: "RECIBO" | "NOTA_CREDITO";
	/** Nota de crédito: o recibo que corrige. */
	relatedInvoiceId?: number | null;
};

export type CompanyProfile = {
	name: string;
	legalName: string | null;
	nif: string;
	address: string | null;
	email: string | null;
	logoUrl: string | null;
	ivaRate?: string;
	facebookUrl?: string | null;
	instagramUrl?: string | null;
	twitterUrl?: string | null;
	whatsappUrl?: string | null;
};

export type CustomerProfile = {
	id: string;
	username: string;
	email: string;
	fullName: string | null;
	phone: string | null;
	address: string | null;
	zipCode: string | null;
	city: string | null;
	countryCode: string | null;
	country: string | null;
	nationality: string | null;
	birthDate: string | null;
	placeOfBirth: string | null;
	idNumber: string | null;
	idIssuedBy: string | null;
	idIssuedAt: string | null;
	idExpiresAt: string | null;
	licenseNumber: string | null;
	licenseIssuedBy: string | null;
	licenseIssuedAt: string | null;
	licenseExpiresAt: string | null;
	hasLicensePhoto: boolean;
	licensePhotoUploadedAt: string | null;
	profileComplete: boolean;
};

export type MediaAsset = {
	id: number;
	originalFilename: string;
	storedFilename: string;
	url: string;
	category: string;
	contentType?: string | null;
	sizeBytes?: number | null;
	uploadedAt: string;
};

export type PostComment = {
	id: number;
	authorName: string;
	message: string;
	createdAt: string;
};

export type AppNotification = {
	id: number;
	type: "BOOKING" | "CONTACT_MESSAGE" | "REVIEW";
	title: string;
	body: string | null;
	linkUrl: string | null;
	relatedEntityId: number | null;
	read: boolean;
	createdAt: string;
};

// GET /public/payment/{bookingId} — ver PaymentController.summary()
export type PaymentSummary = {
	bookingId: number;
	vehicle: string;
	startDate: string;
	endDate: string;
	hasExtraDriver: boolean;
	discountPercent: number | null;
	totalPrice: number;
	amountCve: number;
	status: string;
	paymentStatus: string;
	merchantRef: string | null;
	payable: boolean;
	customerName: string | null;
	customerEmail: string | null;
	billingAddress: string | null;
	billingCity: string | null;
	billingPostCode: string | null;
	billingCountryCode: string | null;
	profileComplete: boolean;
	/** Reserva por pagar: hora a que o servidor a cancela automaticamente. */
	expiresAt?: string | null;
	lastAttempt?: {
		merchantRef: string;
		status: string;
		panMasked: string | null;
		errorMessage: string | null;
		createdAt: string;
		respondedAt: string | null;
	};
};

// POST /public/payment/init/{bookingId}
export type PaymentInitResponse = {
	actionUrl: string;
	fields: Record<string, string>;
};

/** Papel (página Papéis e permissões). */
export type RoleRow = {
	id: string;
	name: string;
	level: string;
	label: string;
	description: string | null;
	rank: number;
	system: boolean;
	is_staff: boolean;
	users: number;
	permissions: string[];
};

export type PermissionRow = { code: string; label: string; description: string | null; group: string };

export type AppSettingRow = { key: string; value: string; label: string; description: string | null };

// Aluguer feito fora do sistema (Excel, Booking.com…): bloqueia o carro até ao fim.
export type ExternalRentalSource = "EXCEL" | "BOOKING_COM" | "RENTALCARS" | "BALCAO" | "OUTRO";

export const EXTERNAL_SOURCES: { value: ExternalRentalSource; label: string }[] = [
	{ value: "EXCEL", label: "Folha de Excel" },
	{ value: "BOOKING_COM", label: "Booking.com" },
	{ value: "RENTALCARS", label: "Rentalcars" },
	{ value: "BALCAO", label: "Balcão" },
	{ value: "OUTRO", label: "Outro" },
];

export type ExternalRental = {
	id: number;
	vehicleId: number;
	vehicleName: string;
	licensePlate: string | null;
	startDate: string;
	endDate: string;
	source: ExternalRentalSource;
	sourceDetail: string | null;
	sourceLabel: string;
	customerName: string | null;
	amount: number | null; // null sem a permissão finance.view
	reference: string | null;
	notes: string | null;
	status: "ACTIVE" | "CANCELLED";
	state: "SCHEDULED" | "ONGOING" | "ENDED" | "CANCELLED";
	createdAt: string;
};

export type RentalReportRow = {
	type: "SYSTEM" | "EXTERNAL";
	source: string;
	reference: string;
	id: number;
	vehicleId: number;
	vehicle: string;
	licensePlate: string | null;
	start: string;
	end: string;
	days: number;
	daysInPeriod: number;
	customer: string | null;
	value: number | null;
	valueInPeriod: number | null;
	status: string;
	note: string | null;
};

export type RentalReportVehicle = {
	vehicleId: number;
	vehicle: string;
	licensePlate: string | null;
	systemRentals: number;
	externalRentals: number;
	systemDays: number;
	externalDays: number;
	occupancyPercent: number;
	systemValue: number;
	externalValue: number;
	totalValue: number;
};

export type RentalReport = {
	from: string;
	to: string;
	periodDays: number;
	source: string;
	rows: RentalReportRow[];
	perVehicle: RentalReportVehicle[];
	byMonth: RentalReportMonth[];
	totals: {
		rentals: number;
		systemRentals: number;
		externalRentals: number;
		days: number;
		systemDays: number;
		externalDays: number;
		occupancyPercent: number;
		systemValue: number;
		externalValue: number;
		totalValue: number;
	};
};

// Vista por mês do painel (GET /dashboard/stats/month). Valores null sem "finance.view".
export type MonthPeriodStats = {
	month: string; // "2026-11"
	from: string;
	to: string;
	rentals: number;
	systemRentals: number;
	externalRentals: number;
	rentedDays: number;
	occupancyPercent: number;
	vehicles: number;
	revenue: number | null;
	revenueSystem: number | null;
	revenueExternal: number | null;
	pending: number | null;
	pendingCount: number;
	/** Expiradas: caíram sem nunca serem pagas. */
	cancelled: number | null;
	cancelledCount: number;
	/** Canceladas: pagas e depois canceladas (estorno feito ou por fazer). */
	cancelledPaid?: number | null;
	cancelledPaidCount?: number;
	newBookings: number;
	newUsers: number;
	dailyRevenue: { date: string; value: number }[];
	revenueByStatus: Record<string, number>;
	/** Reembolsos de reservas pagas canceladas pela equipa (no mês em que deviam começar). */
	refunded?: number | null;
	refundCount?: number;
};

export type MonthStats = { current: MonthPeriodStats; previous: MonthPeriodStats };

export type RentalReportMonth = {
	month: string;
	rentals: number;
	systemRentals: number;
	externalRentals: number;
	days: number;
	systemDays: number;
	externalDays: number;
	occupancyPercent: number;
	systemValue: number;
	externalValue: number;
	totalValue: number;
};
