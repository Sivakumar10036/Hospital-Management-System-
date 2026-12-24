const crypto = require('crypto');

/**
 * Secure Payment Provider Interface.
 * Abstracts external payment gateway calls without storing any card numbers, CVVs, or credentials.
 */
class SecurePaymentProvider {
  /**
   * Processes a payment charge using a tokenized/method-level request.
   * @param {{ amount: number, currency: string, paymentMethod: string, billId: string, idempotencyKey: string, simulateFailure?: boolean }} params
   */
  async processPayment({ amount, currency, paymentMethod, billId, simulateFailure = false }) {
    const transactionId = `TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

    if (simulateFailure) {
      return {
        status: 'FAILED',
        transactionId,
        amount,
        currency,
        paymentMethod,
        billId,
        processedAt: new Date(),
      };
    }

    return {
      status: 'SUCCESS',
      transactionId,
      amount,
      currency,
      paymentMethod,
      billId,
      processedAt: new Date(),
    };
  }
}

module.exports = new SecurePaymentProvider();
