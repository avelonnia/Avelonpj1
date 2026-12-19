import { z } from "zod";

export const marketCodeSchema = z.enum(["FR", "EU", "US"]);
export const localeSchema = z.enum(["fr", "en"]);
export const clientTypeSchema = z.enum(["B2B", "B2C"]);
export const taxRegimeSchema = z.enum([
  "STANDARD",
  "EXEMPT_293B",
  "REVERSE_CHARGE",
  "EXPORT",
  "US_SALES_TAX",
]);
export const operationNatureSchema = z.enum(["GOODS", "SERVICES", "MIXED"]);
export const lineItemTypeSchema = z.enum(["GOODS", "SERVICES"]);
export const documentTypeSchema = z.enum([
  "QUOTE",
  "INVOICE",
  "DEPOSIT",
  "CREDIT_NOTE",
]);

export const addressSchema = z.object({
  line1: z.string().trim().max(200).default(""),
  line2: z.string().trim().max(200).optional().default(""),
  postalCode: z.string().trim().max(32).default(""),
  city: z.string().trim().max(120).default(""),
  state: z.string().trim().max(120).optional().default(""),
  country: z.string().trim().max(120).default("France"),
});

export const clientFormSchema = z.object({
  clientType: clientTypeSchema,
  displayName: z.string().trim().min(2, "Nom requis (2 caractères min.)"),
  legalName: z.string().trim().optional().default(""),
  contactName: z.string().trim().optional().default(""),
  emailPrimary: z.string().trim().email("Adresse email invalide"),
  emailCcRaw: z.string().trim().optional().default(""),
  phone: z.string().trim().optional().default(""),
  countryCode: marketCodeSchema,
  countryIso: z.string().trim().length(2, "Code ISO 2 lettres requis"),
  siren: z.string().trim().optional().default(""),
  vatNumber: z.string().trim().optional().default(""),
  taxId: z.string().trim().optional().default(""),
  currency: z.string().trim().length(3, "Devise ISO 3 lettres"),
  locale: localeSchema,
  paymentTermsDays: z.coerce.number().int().min(0).max(365),
  remindersEnabled: z.boolean().default(true),
  tagsRaw: z.string().trim().optional().default(""),
  internalNotes: z.string().trim().optional().default(""),
  billingAddress: addressSchema,
});

export const documentLineFormSchema = z.object({
  id: z.string(),
  catalogItemId: z.string().nullable().optional(),
  lineType: lineItemTypeSchema,
  description: z.string().trim().min(1, "Description requise"),
  quantity: z.coerce.number().positive("Quantité > 0"),
  unit: z.string().trim().min(1, "Unité requise"),
  unitPrice: z.coerce.number().min(0, "Prix >= 0"),
  discountPercent: z.coerce.number().min(0).max(100),
  taxRatePercent: z.coerce.number().min(0).max(100),
});

export const documentEditorSchema = z.object({
  docType: documentTypeSchema,
  clientId: z.string().min(1, "Sélectionnez un client"),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  dueDate: z.string().nullable(),
  quoteValidUntil: z.string().nullable(),
  serviceOrDeliveryDate: z.string().nullable(),
  operationNature: operationNatureSchema,
  taxRegime: taxRegimeSchema,
  vatOnDebits: z.boolean(),
  currency: z.string().trim().length(3),
  fxRate: z.coerce.number().positive("Taux FX > 0"),
  poNumber: z.string().trim().max(80).optional().default(""),
  hasDistinctShippingAddress: z.boolean().default(false),
  shippingAddress: addressSchema.optional(),
  publicNotes: z.string().trim().max(2000).optional().default(""),
  internalNotes: z.string().trim().max(2000).optional().default(""),
  lines: z
    .array(documentLineFormSchema)
    .min(1, "Ajoutez au moins une ligne de facturation"),
});

export const paymentFormSchema = z.object({
  amount: z.coerce.number().positive("Montant doit être > 0"),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  method: z.enum([
    "BANK_TRANSFER",
    "SEPA",
    "ACH",
    "WIRE",
    "CARD",
    "STRIPE",
    "CHECK",
    "CASH",
    "OTHER",
  ]),
  reference: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
});

export const expenseFormSchema = z.object({
  vendorName: z.string().trim().min(2, "Fournisseur requis"),
  category: z.enum([
    "SOFTWARE",
    "SUBCONTRACTING",
    "MARKETING",
    "PAYROLL",
    "TAXES",
    "OFFICE",
    "OTHER",
  ]),
  expenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
  amount: z.coerce.number().positive("Montant > 0"),
  taxAmount: z.coerce.number().min(0, "TVA >= 0"),
  currency: z.string().trim().length(3),
  marketScope: marketCodeSchema,
  status: z.enum(["PAID", "SCHEDULED"]),
  notes: z.string().trim().max(500).optional().default(""),
});

export const catalogItemFormSchema = z.object({
  sku: z.string().trim().max(64).optional().default(""),
  name: z.string().trim().min(2, "Nom requis"),
  description: z.string().trim().max(500).optional().default(""),
  itemType: lineItemTypeSchema,
  unit: z.string().trim().min(1, "Unité requise"),
  unitPrice: z.coerce.number().min(0, "Prix >= 0"),
  currency: z.string().trim().length(3),
  defaultTaxRatePercent: z.coerce.number().min(0).max(100),
});

export const agencyServiceRequestSchema = z.object({
  serviceType: z.enum([
    "EINVOICING_AUDIT",
    "SOFTWARE_SETUP",
    "REMOTE_TRAINING",
    "CUSTOM_AUTOMATION",
  ]),
  marketScope: z.enum(["FR", "EU", "US", "MULTI"]),
  preferredLocale: localeSchema,
  notes: z.string().trim().min(10, "Décrivez votre besoin (10 caractères min.)"),
});
