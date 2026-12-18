export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount || 0);
  const clean = Number.isInteger(num) ? num.toString() : num.toFixed(2);
  return `${symbol}${clean}`;
}

export function generateOrderId(prefix = 'RCX') {
  const cleanPrefix = String(prefix || 'RCX')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6) || 'ORD';
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#${cleanPrefix}${num}`;
}

export function getOrderEtaInfo(orderMode, settings, { insideBillMart = false } = {}) {
  const isTakeaway = orderMode === 'Takeaway';
  const rawMins = Number(
    isTakeaway
      ? insideBillMart
        ? 15
        : settings?.delivery_time_mins ?? 30
      : settings?.prep_time_mins ?? 15
  );
  if (!Number.isFinite(rawMins) || rawMins <= 0) return null;

  const readyAt = new Date(Date.now() + rawMins * 60 * 1000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const label = isTakeaway ? 'Approx. Delivery / Pickup Time' : 'Approx. Making Time';
  const durationText = `~${rawMins} mins`;
  return {
    label,
    mins: rawMins,
    durationText,
    readyAt,
    summaryText: `${durationText} (by ~${readyAt})`,
  };
}

export function buildWhatsAppOrderMessage({
  orderId,
  cafeName,
  currency = '₹',
  customerName,
  customerPhone,
  orderType,
  customerLocation,
  locationMapUrl,
  insideBillMart,
  paymentMethod,
  estimatedTime,
  notes,
  cartItems,
  subtotal,
  gstAmount,
  discountAmount,
  total,
}) {
  const timeStr = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const lines = [
    `*${cafeName} — New Order*`,
    `Order ID: *${orderId}*  |  ${timeStr}`,
  ];

  if (orderType) {
    lines.push(`Type: ${orderType}`);
  }
  if (customerLocation?.trim()) {
    lines.push(`Location: ${customerLocation.trim()}`);
  }
  if (locationMapUrl?.trim()) {
    lines.push(`Map: ${locationMapUrl.trim()}`);
  }
  if (typeof insideBillMart === 'boolean') {
    lines.push(
      insideBillMart
        ? `*Inside BillMart Premises: Yes* (Customer is inside BillMart)`
        : `Inside BillMart Premises: No`
    );
  }
  if (customerName?.trim()) {
    lines.push(`Customer: *${customerName.trim()}*`);
  }
  if (customerPhone?.trim()) {
    lines.push(`Phone: ${customerPhone.trim()}`);
  }
  if (paymentMethod) {
    lines.push(`Payment: ${paymentMethod}`);
  }
  if (estimatedTime) {
    lines.push(`Est. Time: ${estimatedTime}`);
  }

  lines.push(`━━━━━━━━━━━━━━━━━━━━`);

  cartItems.forEach((entry, idx) => {
    const customParts = [];
    if (entry.selectedVariant?.name) {
      customParts.push(entry.selectedVariant.name);
    }
    if (entry.selectedAddons?.length) {
      customParts.push(entry.selectedAddons.map((a) => `+${a.name}`).join(', '));
    }
    if (entry.itemNote) {
      customParts.push(entry.itemNote);
    }
    const customText = customParts.length ? ` (${customParts.join(', ')})` : '';
    const lineTotal = entry.unitPrice * entry.quantity;
    lines.push(
      `${idx + 1}. *${entry.item.name}*${customText} × ${entry.quantity} — ${formatCurrency(lineTotal, currency)}`
    );
  });

  lines.push(`━━━━━━━━━━━━━━━━━━━━`);

  if (gstAmount > 0 || discountAmount > 0) {
    lines.push(`Subtotal: ${formatCurrency(subtotal, currency)}`);
    if (gstAmount > 0) {
      lines.push(`GST: ${formatCurrency(gstAmount, currency)}`);
    }
    if (discountAmount > 0) {
      lines.push(`Promo Discount: -${formatCurrency(discountAmount, currency)}`);
    }
  }

  if (notes?.trim()) {
    lines.push(`Note: _${notes.trim()}_`);
  }

  lines.push(`*Total Payable: ${formatCurrency(total, currency)}*`);

  return lines.join('\n');
}

export function buildWhatsAppUrl(phoneNumber, message) {
  let digitsOnly = String(phoneNumber || '').replace(/\D/g, '');
  if (digitsOnly.length === 10) {
    digitsOnly = `91${digitsOnly}`;
  }
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${digitsOnly}?text=${encoded}`;
}
