
import { useEffect, useState } from 'react';
import { Bell, BellRing, X, AlertCircle, CheckCircle2 } from 'lucide-react';

type Props = {
  accountId: string;
};

type PromptStatus =
  | 'checking'
  | 'invite'
  | 'blocked'
  | 'unsupported'
  | 'subscribed'
  | 'error';

function decodeVapidKey(value: string): Uint8Array {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

export default function FamilyPushPrompt({ accountId }: Props) {
  const [status, setStatus] = useState<PromptStatus>('checking');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const checkDevice = async () => {
      const dismissed = sessionStorage.getItem(
        `family-push-dismissed-${accountId}`,
      );

      if (dismissed) {
        setVisible(false);
        return;
      }

      setVisible(true);

      if (
        !('Notification' in window) ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window)
      ) {
        setStatus('unsupported');
        return;
      }

      if (Notification.permission === 'denied') {
        setStatus('blocked');
        return;
      }

      if (Notification.permission === 'granted') {
        try {
          const registration = await navigator.serviceWorker.ready;
          const subscription = await registration.pushManager.getSubscription();

          if (cancelled) return;

          if (subscription) {
            const response = await fetch('/api/family-push/subscribe', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(subscription),
            });

            if (!response.ok) {
              throw new Error('No se pudo sincronizar el dispositivo.');
            }

            if (!cancelled) setStatus('subscribed');
            return;
          }
        } catch {
          if (!cancelled) {
            setError('No pudimos comprobar el registro de este dispositivo.');
            setStatus('error');
          }
          return;
        }
      }

      if (!cancelled) setStatus('invite');
    };

    void checkDevice();

    return () => {
      cancelled = true;
    };
  }, [accountId]);

  const dismiss = () => {
    sessionStorage.setItem(`family-push-dismissed-${accountId}`, '1');
    setVisible(false);
  };

  const activate = async () => {
    setBusy(true);
    setError('');

    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) {
        throw new Error('Este navegador no permite recibir notificaciones.');
      }

      if (Notification.permission === 'denied') {
        setStatus('blocked');
        return;
      }

      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();

        if (permission !== 'granted') {
          setStatus(permission === 'denied' ? 'blocked' : 'invite');
          return;
        }
      }

      const keyResponse = await fetch('/api/family-push/public-key');
      const keyData = await keyResponse.json();

      if (!keyResponse.ok || !keyData.publicKey) {
        throw new Error(keyData.error || 'No se pudo obtener la clave de notificaciones.');
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(keyData.publicKey).buffer as ArrayBuffer,
        });
      }

      const response = await fetch('/api/family-push/subscribe', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'No se pudo registrar este dispositivo.');
      }

      setStatus('subscribed');
      sessionStorage.removeItem(`family-push-dismissed-${accountId}`);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'No pudimos activar las notificaciones.',
      );
      setStatus('error');
    } finally {
      setBusy(false);
    }
  };

  if (!visible || status === 'checking' || status === 'subscribed') {
    return null;
  }

  return (
    <section className="family-push-prompt" aria-live="polite">
      <button
        className="family-push-close"
        onClick={dismiss}
        aria-label="Posponer invitación"
      >
        <X size={18} />
      </button>

      <div className="family-push-icon">
        {status === 'blocked' || status === 'unsupported'
          ? <AlertCircle size={22} />
          : status === 'error'
            ? <Bell size={22} />
            : <BellRing size={22} />}
      </div>

      <div className="family-push-content">
        <span className="eyebrow">MANTENTE CERCA</span>

        <h2>
          {status === 'blocked'
            ? 'Las notificaciones están bloqueadas.'
            : status === 'unsupported'
              ? 'Este navegador no admite notificaciones.'
              : status === 'error'
                ? 'No pudimos completar la activación.'
                : 'No te pierdas las novedades familiares.'}
        </h2>

        <p>
          {status === 'blocked'
            ? 'Puedes habilitarlas desde los ajustes de permisos de este sitio en tu navegador y volver a intentarlo.'
            : status === 'unsupported'
              ? 'Prueba con un navegador compatible y actualizado. En iPhone, utiliza la aplicación instalada en la pantalla de inicio.'
              : status === 'error'
                ? error
                : 'Activa las notificaciones para recibir un aviso cuando se publique una nueva actualización en Nuestra Historia.'}
        </p>

        {status === 'blocked' ? (
          <button className="btn btn-soft" onClick={() => window.open('https://support.google.com/chrome/answer/3220216', '_blank')}>
            Ver cómo habilitarlas
          </button>
        ) : status === 'unsupported' ? null : (
          <button
            className="btn btn-primary"
            onClick={() => void activate()}
            disabled={busy}
          >
            {busy ? 'Activando…' : status === 'error' ? 'Intentar de nuevo' : 'Activar notificaciones'}
          </button>
        )}

        {status === 'invite' && (
          <span className="family-push-note">
            Puedes cambiar esta decisión más adelante.
          </span>
        )}
      </div>
    </section>
  );
}
