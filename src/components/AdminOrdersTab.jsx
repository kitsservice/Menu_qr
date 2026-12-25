import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Monitor,
  Phone,
  Receipt,
  Repeat,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatCurrency } from '../utils/whatsapp';

const STATUS_CONFIG = {
  new: {
    label: 'New',
    badgeClass: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
    nextStatus: 'preparing',
    nextLabel: 'Start Preparing',
  },
  preparing: {
    label: 'Preparing',
    badgeClass: 'bg-[#FDF3EE] text-[#B85028] ring-1 ring-[#F4D3C4]',
    nextStatus: 'ready',
    nextLabel: 'Mark Ready',
  },
  ready: {
    label: 'Ready',
    badgeClass: 'bg-[#EEF5F0] text-[#2E5A44] ring-1 ring-[#C8DFCE]',
    nextStatus: 'completed',
    nextLabel: 'Complete Order',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-stone-100 text-stone-600 ring-1 ring-stone-200',
    nextStatus: null,
    nextLabel: '',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
    nextStatus: null,
    nextLabel: '',
  },
};

function formatDialHref(phone) {
  const cleaned = String(phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export default function AdminOrdersTab({
  orders = [],
  ordersError = '',
  currency = '₹',
  soundEnabled,
  repeatEnabled,
  voiceEnabled,
  desktopAlertsEnabled,
  notificationPermission,
  onToggleSound,
  onToggleRepeat,
  onToggleVoice,
  onToggleDesktopAlerts,
  onUpdateStatus,
  onDeleteOrder,
  onBack,
  backLabel = 'Back',
}) {
  const [statusFilter, setStatusFilter] = useState('all');

  const counts = useMemo(() => {
    const map = { all: orders.length, new: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 };
    for (const ord of orders) {
      const s = ord.status || 'new';
      if (map[s] !== undefined) map[s] += 1;
    }
    return map;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => (o.status || 'new') === statusFilter);
  }, [orders, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Header / Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 hover:text-stone-900"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {backLabel}
              </button>
            )}
            <p className="text-xs font-bold text-stone-800">
              Live Order Queue ({orders.length})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                soundEnabled
                  ? 'border-[#C8DFCE] bg-[#EEF5F0] text-[#2E5A44]'
                  : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
              }`}
            >
              {soundEnabled ? (
                <>
                  <Bell className="h-3.5 w-3.5" />
                  Sound: ON
                </>
              ) : (
                <>
                  <BellOff className="h-3.5 w-3.5" />
                  Sound: OFF
                </>
              )}
            </button>

            {soundEnabled && (
              <>
                <button
                  type="button"
                  onClick={onToggleRepeat}
                  title="Repeat bell every 7 seconds until you click Start Preparing"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    repeatEnabled
                      ? 'border-[#F4D3C4] bg-[#FDF3EE] text-[#B85028]'
                      : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  {repeatEnabled ? 'Repeat: ON' : 'Repeat: OFF'}
                </button>

                <button
                  type="button"
                  onClick={onToggleVoice}
                  title="Speak customer name and whether order is In-Café or Outside"
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                    voiceEnabled
                      ? 'border-[#C8DFCE] bg-[#EEF5F0] text-[#2E5A44]'
                      : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="h-3.5 w-3.5" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {voiceEnabled ? 'Voice: ON' : 'Voice: OFF'}
                </button>
              </>
            )}

            {notificationPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onToggleDesktopAlerts}
                title="Show native Windows/macOS desktop popup notifications even when the browser is minimized"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                  desktopAlertsEnabled && notificationPermission === 'granted'
                    ? 'border-[#C8DFCE] bg-[#EEF5F0] text-[#2E5A44]'
                    : notificationPermission === 'denied'
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                }`}
              >
                {desktopAlertsEnabled && notificationPermission === 'granted' ? (
                  <BellRing className="h-3.5 w-3.5" />
                ) : (
                  <Monitor className="h-3.5 w-3.5" />
                )}
                {desktopAlertsEnabled && notificationPermission === 'granted'
                  ? 'Desktop Alerts: ON'
                  : notificationPermission === 'denied'
                    ? 'Desktop Alerts: Blocked'
                    : 'Desktop Alerts: OFF'}
              </button>
            )}
          </div>
        </div>

        {notificationPermission === 'denied' && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-800">
            Desktop notifications are blocked in your browser settings. Click the lock / site-info icon next to the URL bar, set <strong>Notifications</strong> to <strong>Allow</strong>, then click <strong>Desktop Alerts</strong> again.
          </p>
        )}

        {soundEnabled && (
          <div className="grid gap-2.5 border-t border-stone-100 pt-3 sm:grid-cols-2">
            {[
              {
                label: 'In Café / Dine-In',
                soundName: 'Counter Service Bell',
                cardClass: 'border-[#C8DFCE] bg-[#EEF5F0]/55',
                titleClass: 'text-[#2E5A44]',
              },
              {
                label: 'Outside Café / Takeaway',
                soundName: 'Doorbell Ding-Dong',
                cardClass: 'border-amber-200 bg-amber-50/65',
                titleClass: 'text-amber-900',
              },
            ].map((cfg) => (
              <div
                key={cfg.label}
                className={`rounded-xl border px-3 py-2 ${cfg.cardClass}`}
              >
                <p className={`text-[11px] font-bold ${cfg.titleClass}`}>
                  {cfg.label}
                </p>
                <p className="truncate text-xs font-semibold text-stone-700">
                  {cfg.soundName}
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'new', label: `New (${counts.new})` },
            { id: 'preparing', label: `Preparing (${counts.preparing})` },
            { id: 'ready', label: `Ready (${counts.ready})` },
            { id: 'completed', label: `Completed (${counts.completed})` },
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setStatusFilter(chip.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                statusFilter === chip.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {ordersError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="space-y-1">
            <p className="font-bold">{ordersError}</p>
            {String(ordersError).toLowerCase().includes('permission') && (
              <p className="text-rose-800">
                Publish the updated <code>firebase/firestore.rules</code> (with the{' '}
                <code>orders</code> collection rule) in{' '}
                <strong>Firebase Console → Firestore Database → Rules</strong>.
              </p>
            )}
          </div>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <Receipt className="mx-auto h-9 w-9 text-[#B85028]" />
          <h3 className="mt-3 text-base font-bold text-stone-900">
            {orders.length === 0 ? 'No orders recorded yet' : 'No orders in this status'}
          </h3>
          <p className="mt-1 text-xs text-stone-500">
            Orders placed by customers through the QR menu will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const status = order.status || 'new';
            const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.new;
            const dialHref = formatDialHref(order.customerPhone);
            const createdDate = order.createdAt ? new Date(order.createdAt) : null;
            const timeLabel =
              createdDate && !Number.isNaN(createdDate.getTime())
                ? createdDate.toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-[#B85028]">
                        {order.orderId}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${cfg.badgeClass}`}
                      >
                        {cfg.label}
                      </span>
                      {order.orderType && (
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                          {order.orderType}
                        </span>
                      )}
                      {typeof order.insideBillMart === 'boolean' && (
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            order.insideBillMart
                              ? 'bg-[#EEF5F0] text-[#2E5A44]'
                              : 'bg-stone-100 text-stone-600'
                          }`}
                        >
                          {order.insideBillMart
                            ? 'Inside BillMart Premises'
                            : 'Outside BillMart Premises'}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                      {timeLabel && <span>{timeLabel}</span>}
                      {order.customerName && (
                        <span className="inline-flex items-center gap-1 text-stone-700">
                          <User className="h-3 w-3" />
                          {order.customerName}
                        </span>
                      )}
                      {order.customerPhone && (
                        dialHref ? (
                          <a
                            href={dialHref}
                            className="inline-flex items-center gap-1 font-semibold text-[#2E5A44] hover:underline"
                          >
                            <Phone className="h-3 w-3" />
                            {order.customerPhone}
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {order.customerPhone}
                          </span>
                        )
                      )}
                      {order.customerLocation && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {order.customerLocation}
                        </span>
                      )}
                      {/^https?:\/\//i.test(order.locationMapUrl || '') && (
                        <a
                          href={order.locationMapUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#B85028] hover:underline"
                        >
                          View Map
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-extrabold text-stone-900">
                      {formatCurrency(order.total, currency)}
                    </p>
                    {order.paymentMethod && (
                      <p className="text-[11px] text-stone-500">{order.paymentMethod}</p>
                    )}
                  </div>
                </div>

                {/* Ordered Items */}
                {Array.isArray(order.items) && order.items.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-stone-700">
                    {order.items.map((entry, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2">
                        <span>
                          <strong>{entry.quantity}×</strong> {entry.name}
                          {entry.details ? (
                            <span className="text-stone-500"> ({entry.details})</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 font-semibold text-stone-900">
                          {formatCurrency(entry.lineTotal, currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {(order.notes || order.estimatedTime) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-xl bg-stone-50 px-3 py-2 text-[11px] text-stone-600">
                    {order.estimatedTime && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#2E5A44]">
                        <Clock className="h-3 w-3" />
                        ETA: {order.estimatedTime}
                      </span>
                    )}
                    {order.notes && (
                      <span>
                        <strong>Note:</strong> {order.notes}
                      </span>
                    )}
                  </div>
                )}

                {/* Status Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {cfg.nextStatus && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(order.id, cfg.nextStatus)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#B85028] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9F421E]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {cfg.nextLabel}
                      </button>
                    )}
                    {dialHref && (
                      <a
                        href={dialHref}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#C8DFCE] bg-[#EEF5F0] px-3 py-1.5 text-xs font-semibold text-[#2E5A44] transition hover:bg-[#E1EFE5]"
                        title={`Call ${order.customerPhone}`}
                      >
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    )}
                    {status !== 'cancelled' && status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(order.id, 'cancelled')}
                        className="rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-rose-50 hover:text-rose-700"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteOrder(order)}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete order record"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
