import { supabase } from '../../../lib/supabase';

export type DigitalServiceType = 'e_wallet' | 'bank_transfer' | 'cash_withdrawal' | 'other';
export type DigitalTxStatus = 'success' | 'failed' | 'cancelled';

export interface DigitalTxRecord {
  id: string;
  service_type: DigitalServiceType;
  provider_name: string | null;
  customer_name: string | null;
  customer_contact: string | null;
  transaction_amount: number;
  service_fee: number;
  customer_total: number;
  status: DigitalTxStatus;
  reference_note: string | null;
  created_at: string;
}

export async function fetchDigitalTransactions(storeId: string): Promise<DigitalTxRecord[]> {
  const { data, error } = await supabase
    .from('digital_transactions')
    .select(
      'id, service_type, provider_name, customer_name, customer_contact, transaction_amount, service_fee, customer_total, status, reference_note, created_at'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    service_type: row.service_type as DigitalServiceType,
    provider_name: (row.provider_name as string | null) ?? null,
    customer_name: (row.customer_name as string | null) ?? null,
    customer_contact: (row.customer_contact as string | null) ?? null,
    transaction_amount: Number(row.transaction_amount ?? 0),
    service_fee: Number(row.service_fee ?? 0),
    customer_total: Number(row.customer_total ?? 0),
    status: row.status as DigitalTxStatus,
    reference_note: (row.reference_note as string | null) ?? null,
    created_at: row.created_at as string,
  }));
}

export async function createDigitalTransaction(params: {
  serviceType: DigitalServiceType;
  transactionAmount: number;
  serviceFee: number;
  status: DigitalTxStatus;
  providerName?: string;
  customerName?: string;
  customerContact?: string;
  referenceNote?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('create_digital_transaction', {
    p_service_type: params.serviceType,
    p_transaction_amount: params.transactionAmount,
    p_service_fee: params.serviceFee,
    p_status: params.status,
    p_provider_name: params.providerName?.trim() || null,
    p_customer_name: params.customerName?.trim() || null,
    p_customer_contact: params.customerContact?.trim() || null,
    p_external_cost_amount: null,
    p_reference_note: params.referenceNote?.trim() || null,
  });

  if (error) throw error;
}

export async function updateDigitalTransactionStatus(
  transactionId: string,
  newStatus: DigitalTxStatus
): Promise<void> {
  const { error } = await supabase.rpc('update_digital_transaction_status', {
    p_transaction_id: transactionId,
    p_new_status: newStatus,
  });

  if (error) throw error;
}
