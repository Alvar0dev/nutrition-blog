import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CLIENT_PROFILE,
  GOAL_OPTIONS,
  buildCheckInWhatsAppUrl,
  buildCheckInsCsv,
  computeProgressMetrics,
  getFirestoreErrorMessage,
  getTodayIsoDate,
  isFirestoreSetupOrOfflineError,
  sortCheckInsDesc,
  validateCheckInInput,
  validateProfileInput,
} from '../lib/clientPortalHelpers.js';
import {
  addClientCheckIn,
  deleteClientCheckIn,
  loadClientPortalData,
  saveClientProfile,
  updateClientCheckIn,
} from '../lib/clientPortalService.js';
import WeightEvolutionChart from './WeightEvolutionChart.jsx';

function createInitialCheckInForm() {
  return {
    date: getTodayIsoDate(),
    weightKg: '',
    adherence: '8',
    energy: '4',
    notes: '',
  };
}

function toProfileFormState(profile = DEFAULT_CLIENT_PROFILE) {
  return {
    goal: profile.goal || DEFAULT_CLIENT_PROFILE.goal,
    targetWeightKg:
      profile.targetWeightKg !== null && profile.targetWeightKg !== undefined
        ? String(profile.targetWeightKg)
        : '',
    heightCm:
      profile.heightCm !== null && profile.heightCm !== undefined ? String(profile.heightCm) : '',
    notes: profile.notes || '',
  };
}

function formatSignedKg(value) {
  if (value === null || value === undefined) {
    return '—';
  }
  const prefix = value > 0 ? '+' : '';
  return `${prefix}${value} kg`;
}

function formatStreakCaption(streak) {
  if (!streak || streak.totalWeeks === 0) {
    return 'Registra tu 1ª semana';
  }
  if (streak.currentWeeks > 0) {
    if (streak.bestWeeks > streak.currentWeeks) {
      return `Mejor racha: ${streak.bestWeeks} sem.`;
    }
    return streak.loggedThisWeek ? 'Semana actual al día' : 'Registra esta semana';
  }
  return `Mejor racha: ${streak.bestWeeks} sem.`;
}

export default function ClientPortal({ user }) {
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadWarning, setLoadWarning] = useState('');

  const [savedProfile, setSavedProfile] = useState(DEFAULT_CLIENT_PROFILE);
  const [profileForm, setProfileForm] = useState(() =>
    toProfileFormState(DEFAULT_CLIENT_PROFILE)
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  const [checkIns, setCheckIns] = useState([]);
  const [checkInForm, setCheckInForm] = useState(createInitialCheckInForm);
  const [editingCheckInId, setEditingCheckInId] = useState('');
  const [isSavingCheckIn, setIsSavingCheckIn] = useState(false);
  const [checkInFeedback, setCheckInFeedback] = useState(null);
  const [deletingCheckInId, setDeletingCheckInId] = useState('');
  const checkInFormRef = useRef(null);

  const isEditingCheckIn = Boolean(editingCheckInId);

  useEffect(() => {
    let active = true;

    async function fetchPortalData() {
      setIsLoadingData(true);
      setLoadWarning('');

      try {
        const data = await loadClientPortalData(user.uid);
        if (!active) {
          return;
        }
        setSavedProfile(data.profile);
        setProfileForm(toProfileFormState(data.profile));
        setCheckIns(data.checkIns);
      } catch (error) {
        if (!active) {
          return;
        }
        setLoadWarning(getFirestoreErrorMessage(error));
      } finally {
        if (active) {
          setIsLoadingData(false);
        }
      }
    }

    if (user?.uid) {
      fetchPortalData();
    } else {
      setIsLoadingData(false);
    }

    return () => {
      active = false;
    };
  }, [user?.uid]);

  const activeProfileForMetrics = useMemo(() => {
    const validated = validateProfileInput(profileForm);
    return validated.valid ? validated.value : savedProfile;
  }, [profileForm, savedProfile]);

  const metrics = useMemo(
    () => computeProgressMetrics(activeProfileForMetrics, checkIns),
    [activeProfileForMetrics, checkIns]
  );

  const whatsAppUrl = useMemo(() => {
    const hasDraftWeight = String(checkInForm.weightKg || '').trim() !== '';
    const latestCheckIn = checkIns[0] || null;
    const summaryCheckIn = hasDraftWeight ? checkInForm : latestCheckIn;

    return buildCheckInWhatsAppUrl({
      clientName: user?.displayName || '',
      clientEmail: user?.email || '',
      profile: activeProfileForMetrics,
      checkIn: summaryCheckIn,
      metrics,
    });
  }, [user?.displayName, user?.email, activeProfileForMetrics, checkInForm, checkIns, metrics]);

  const handleProfileChange = (field) => (event) => {
    const value = event.target.value;
    setProfileForm((prev) => ({ ...prev, [field]: value }));
    if (profileFeedback) {
      setProfileFeedback(null);
    }
  };

  const handleCheckInChange = (field) => (event) => {
    const value = event.target.value;
    setCheckInForm((prev) => ({ ...prev, [field]: value }));
    if (checkInFeedback) {
      setCheckInFeedback(null);
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setProfileFeedback(null);

    const validation = validateProfileInput(profileForm);
    if (!validation.valid) {
      setProfileFeedback({ type: 'error', message: validation.error });
      return;
    }

    setIsSavingProfile(true);
    try {
      const persisted = await saveClientProfile(user.uid, validation.value);
      setSavedProfile(persisted);
      setProfileForm(toProfileFormState(persisted));
      setLoadWarning('');
      setProfileFeedback({
        type: 'success',
        message: 'Objetivo y datos base guardados correctamente en tu ficha.',
      });
    } catch (error) {
      const message = getFirestoreErrorMessage(error);
      if (isFirestoreSetupOrOfflineError(error)) {
        setLoadWarning(message);
      }
      setProfileFeedback({ type: 'error', message });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleStartEditCheckIn = (item) => {
    setEditingCheckInId(item.id);
    setCheckInForm({
      date: item.date || getTodayIsoDate(),
      weightKg:
        item.weightKg !== undefined && item.weightKg !== null ? String(item.weightKg) : '',
      adherence:
        item.adherence !== undefined && item.adherence !== null ? String(item.adherence) : '8',
      energy: item.energy !== undefined && item.energy !== null ? String(item.energy) : '4',
      notes: item.notes || '',
    });
    setCheckInFeedback(null);
    checkInFormRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCancelEditCheckIn = () => {
    setEditingCheckInId('');
    setCheckInForm(createInitialCheckInForm());
    setCheckInFeedback(null);
  };

  const handleSubmitCheckIn = async (event) => {
    event.preventDefault();
    setCheckInFeedback(null);

    const validation = validateCheckInInput(checkInForm);
    if (!validation.valid) {
      setCheckInFeedback({ type: 'error', message: validation.error });
      return;
    }

    setIsSavingCheckIn(true);
    try {
      if (editingCheckInId) {
        const updated = await updateClientCheckIn(user.uid, editingCheckInId, validation.value);
        setCheckIns((prev) =>
          sortCheckInsDesc(
            prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
          )
        );
        setEditingCheckInId('');
        setCheckInForm(createInitialCheckInForm());
        setLoadWarning('');
        setCheckInFeedback({
          type: 'success',
          message: 'Check-in actualizado correctamente en tu evolución.',
        });
      } else {
        const created = await addClientCheckIn(user.uid, validation.value);
        setCheckIns((prev) => sortCheckInsDesc([created, ...prev]));
        setCheckInForm({
          date: getTodayIsoDate(),
          weightKg: '',
          adherence: String(validation.value.adherence),
          energy: String(validation.value.energy),
          notes: '',
        });
        setLoadWarning('');
        setCheckInFeedback({
          type: 'success',
          message: 'Check-in registrado y añadido a tu evolución.',
        });
      }
    } catch (error) {
      const message = getFirestoreErrorMessage(error);
      if (isFirestoreSetupOrOfflineError(error)) {
        setLoadWarning(message);
      }
      setCheckInFeedback({ type: 'error', message });
    } finally {
      setIsSavingCheckIn(false);
    }
  };

  const handleDeleteCheckIn = async (checkInId) => {
    setDeletingCheckInId(checkInId);
    setCheckInFeedback(null);

    try {
      await deleteClientCheckIn(user.uid, checkInId);
      setCheckIns((prev) => prev.filter((item) => item.id !== checkInId));
      if (editingCheckInId === checkInId) {
        setEditingCheckInId('');
        setCheckInForm(createInitialCheckInForm());
      }
    } catch (error) {
      setCheckInFeedback({
        type: 'error',
        message: getFirestoreErrorMessage(error),
      });
    } finally {
      setDeletingCheckInId('');
    }
  };

  const handleExportCsv = () => {
    if (checkIns.length === 0 || typeof window === 'undefined') {
      return;
    }
    const csvContent = buildCheckInsCsv(checkIns);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `checkins-nutricional-coach-${getTodayIsoDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <div data-client-portal className="space-y-6 text-left font-body">
      {loadWarning && (
        <div
          role="alert"
          className="rounded-lg border border-amber-400/50 bg-amber-950/50 px-4 py-3 text-sm text-amber-100 space-y-2"
        >
          <p className="font-semibold">Sincronización en la nube pendiente o sin conexión</p>
          <p className="text-xs sm:text-sm text-amber-100/90">{loadWarning}</p>
        </div>
      )}

      {/* Progress summary metrics */}
      <section aria-label="Resumen de progreso">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-silver/25 bg-accent/5 p-3.5">
            <p className="text-xs uppercase tracking-wider text-silver">Peso actual</p>
            <p className="mt-1 font-display text-xl sm:text-2xl text-accent">
              {metrics.latestWeightKg !== null ? `${metrics.latestWeightKg} kg` : 'Sin datos'}
            </p>
            <p className="mt-0.5 text-xs text-gray-300">
              {metrics.latestDate ? `Último: ${metrics.latestDate}` : 'Añade tu 1er registro'}
            </p>
          </div>

          <div className="rounded-xl border border-silver/25 bg-accent/5 p-3.5">
            <p className="text-xs uppercase tracking-wider text-silver">Vs objetivo</p>
            <p className="mt-1 font-display text-xl sm:text-2xl text-accent">
              {formatSignedKg(metrics.deltaToTargetKg)}
            </p>
            <p className="mt-0.5 text-xs text-gray-300">
              {activeProfileForMetrics.targetWeightKg !== null
                ? `Meta: ${activeProfileForMetrics.targetWeightKg} kg`
                : 'Define un peso meta'}
            </p>
          </div>

          <div className="rounded-xl border border-silver/25 bg-accent/5 p-3.5">
            <p className="text-xs uppercase tracking-wider text-silver">IMC estimado</p>
            <p className="mt-1 font-display text-xl sm:text-2xl text-accent">
              {metrics.bmi !== null ? metrics.bmi : '—'}
            </p>
            <p className="mt-0.5 text-xs text-gray-300">
              {metrics.bmi !== null ? 'Referencia orientativa' : 'Falta estatura y peso'}
            </p>
          </div>

          <div className="rounded-xl border border-silver/25 bg-accent/5 p-3.5">
            <p className="text-xs uppercase tracking-wider text-silver">Check-ins</p>
            <p className="mt-1 font-display text-xl sm:text-2xl text-accent">
              {metrics.totalCheckIns}
            </p>
            <p className="mt-0.5 text-xs text-gray-300">
              {metrics.weightChangeKg !== null
                ? `Cambio: ${formatSignedKg(metrics.weightChangeKg)}`
                : 'Registros guardados'}
            </p>
          </div>

          <div
            data-weekly-streak
            className="col-span-2 sm:col-span-1 rounded-xl border border-silver/25 bg-accent/5 p-3.5"
          >
            <p className="text-xs uppercase tracking-wider text-silver">Racha semanal</p>
            <p className="mt-1 font-display text-xl sm:text-2xl text-accent">
              {metrics.weeklyStreak.currentWeeks} sem.
            </p>
            <p className="mt-0.5 text-xs text-gray-300">
              {formatStreakCaption(metrics.weeklyStreak)}
            </p>
          </div>
        </div>
      </section>

      {/* Weight evolution SVG chart */}
      <WeightEvolutionChart
        checkIns={checkIns}
        targetWeightKg={activeProfileForMetrics.targetWeightKg}
      />

      {/* Main workspace: Goal Profile + Check-in entry */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          noValidate
          className="rounded-xl border border-silver/25 bg-accent/5 p-5 space-y-4"
        >
          <div>
            <h3 className="font-display text-lg text-silver">TU OBJETIVO Y PERFIL</h3>
            <p className="text-xs text-gray-300 mt-0.5">
              Personaliza tus metas para calcular referencias reales en cada revisión.
            </p>
          </div>

          <div>
            <label htmlFor="portal-goal" className="block text-sm font-medium mb-1">
              Objetivo nutricional
            </label>
            <select
              id="portal-goal"
              value={profileForm.goal}
              onChange={handleProfileChange('goal')}
              disabled={isSavingProfile}
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
            >
              {GOAL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="portal-target-weight" className="block text-sm font-medium mb-1">
                Peso meta (kg)
              </label>
              <input
                id="portal-target-weight"
                type="text"
                inputMode="decimal"
                value={profileForm.targetWeightKg}
                onChange={handleProfileChange('targetWeightKg')}
                placeholder="72.0"
                disabled={isSavingProfile}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="portal-height" className="block text-sm font-medium mb-1">
                Estatura (cm)
              </label>
              <input
                id="portal-height"
                type="text"
                inputMode="numeric"
                value={profileForm.heightCm}
                onChange={handleProfileChange('heightCm')}
                placeholder="175"
                disabled={isSavingProfile}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="portal-profile-notes" className="block text-sm font-medium mb-1">
              Preferencias o notas base
            </label>
            <textarea
              id="portal-profile-notes"
              rows={2}
              value={profileForm.notes}
              onChange={handleProfileChange('notes')}
              placeholder="Horarios de entreno, alergias o recordatorios..."
              disabled={isSavingProfile}
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
            />
          </div>

          {profileFeedback && (
            <p
              role={profileFeedback.type === 'error' ? 'alert' : 'status'}
              className={`text-xs sm:text-sm rounded-lg px-3.5 py-2.5 border ${
                profileFeedback.type === 'error'
                  ? 'bg-primary/40 border-primary-light text-accent'
                  : 'bg-emerald-950/60 border-emerald-400/50 text-accent'
              }`}
            >
              {profileFeedback.message}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingProfile}
            className="w-full bg-primary text-accent py-2.5 px-4 rounded-lg font-display text-sm hover:bg-opacity-90 transition-colors disabled:opacity-50"
          >
            {isSavingProfile ? 'GUARDANDO PERFIL...' : 'GUARDAR PERFIL'}
          </button>
        </form>

        <form
          ref={checkInFormRef}
          onSubmit={handleSubmitCheckIn}
          noValidate
          className={`rounded-xl border bg-accent/5 p-5 space-y-4 ${
            isEditingCheckIn ? 'border-primary-light/70' : 'border-silver/25'
          }`}
        >
          <div>
            <h3 className="font-display text-lg text-silver">
              {isEditingCheckIn ? 'EDITAR CHECK-IN SEMANAL' : 'NUEVO CHECK-IN SEMANAL'}
            </h3>
            <p className="text-xs text-gray-300 mt-0.5">
              {isEditingCheckIn
                ? 'Modifica el registro seleccionado y guarda los cambios en tu historial.'
                : 'Registra tu seguimiento en tu ficha privada o compártelo por WhatsApp.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="checkin-date" className="block text-sm font-medium mb-1">
                Fecha
              </label>
              <input
                id="checkin-date"
                type="date"
                required
                value={checkInForm.date}
                onChange={handleCheckInChange('date')}
                disabled={isSavingCheckIn}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="checkin-weight" className="block text-sm font-medium mb-1">
                Peso (kg)
              </label>
              <input
                id="checkin-weight"
                type="text"
                inputMode="decimal"
                required
                value={checkInForm.weightKg}
                onChange={handleCheckInChange('weightKg')}
                placeholder="74.5"
                disabled={isSavingCheckIn}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="checkin-adherence" className="block text-sm font-medium mb-1">
                Adherencia (1-10)
              </label>
              <input
                id="checkin-adherence"
                type="number"
                min={1}
                max={10}
                required
                value={checkInForm.adherence}
                onChange={handleCheckInChange('adherence')}
                disabled={isSavingCheckIn}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="checkin-energy" className="block text-sm font-medium mb-1">
                Energía (1-5)
              </label>
              <input
                id="checkin-energy"
                type="number"
                min={1}
                max={5}
                required
                value={checkInForm.energy}
                onChange={handleCheckInChange('energy')}
                disabled={isSavingCheckIn}
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="checkin-notes" className="block text-sm font-medium mb-1">
              Sensaciones de la semana
            </label>
            <textarea
              id="checkin-notes"
              rows={2}
              value={checkInForm.notes}
              onChange={handleCheckInChange('notes')}
              placeholder="Hambre, descanso, entrenamientos o dudas para la próxima revisión..."
              disabled={isSavingCheckIn}
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-silver/40 text-accent placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-light disabled:opacity-50"
            />
          </div>

          {checkInFeedback && (
            <p
              role={checkInFeedback.type === 'error' ? 'alert' : 'status'}
              className={`text-xs sm:text-sm rounded-lg px-3.5 py-2.5 border ${
                checkInFeedback.type === 'error'
                  ? 'bg-primary/40 border-primary-light text-accent'
                  : 'bg-emerald-950/60 border-emerald-400/50 text-accent'
              }`}
            >
              {checkInFeedback.message}
            </p>
          )}

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={isSavingCheckIn}
              className="flex-1 bg-primary text-accent py-2.5 px-4 rounded-lg font-display text-sm hover:bg-opacity-90 transition-colors disabled:opacity-50"
            >
              {isSavingCheckIn
                ? isEditingCheckIn
                  ? 'ACTUALIZANDO...'
                  : 'GUARDANDO...'
                : isEditingCheckIn
                  ? 'ACTUALIZAR CHECK-IN'
                  : 'GUARDAR CHECK-IN'}
            </button>

            {isEditingCheckIn && (
              <button
                type="button"
                onClick={handleCancelEditCheckIn}
                disabled={isSavingCheckIn}
                className="flex-1 border border-silver/50 text-accent py-2.5 px-4 rounded-lg font-display text-sm hover:border-silver hover:bg-accent/10 transition-colors disabled:opacity-50"
              >
                CANCELAR EDICIÓN
              </button>
            )}

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center border border-silver/50 text-accent py-2.5 px-4 rounded-lg font-display text-sm hover:border-silver hover:bg-accent/10 transition-colors"
            >
              ENVIAR POR WHATSAPP
            </a>
          </div>
        </form>
      </div>

      {/* Check-in history */}
      <section aria-label="Historial de check-ins" className="rounded-xl border border-silver/25 bg-accent/5 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg text-silver">HISTORIAL RECIENTE</h3>
            <p className="text-xs text-gray-300 mt-0.5">
              Solo tú puedes ver, editar, exportar o borrar tus revisiones guardadas.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isLoadingData || checkIns.length === 0}
            className="self-start sm:self-center border border-silver/50 text-accent py-2 px-3.5 rounded-lg font-display text-xs tracking-wide hover:border-silver hover:bg-accent/10 transition-colors disabled:opacity-40"
          >
            EXPORTAR CSV
          </button>
        </div>

        {isLoadingData ? (
          <p role="status" className="py-4 text-sm text-silver">
            Cargando tu historial nutricional...
          </p>
        ) : checkIns.length === 0 ? (
          <p className="py-4 text-sm text-gray-300">
            Aún no tienes check-ins guardados. Completa el formulario superior para registrar tu
            primer punto de partida.
          </p>
        ) : (
          <ul className="divide-y divide-silver/15">
            {checkIns.map((item) => (
              <li
                key={item.id}
                className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="font-semibold text-accent">{item.date}</span>
                    <span className="text-silver font-medium">{item.weightKg} kg</span>
                    <span className="text-xs text-gray-300">
                      Adherencia {item.adherence}/10 · Energía {item.energy}/5
                    </span>
                    {editingCheckInId === item.id && (
                      <span className="text-xs font-medium text-primary-light">Editando</span>
                    )}
                  </div>
                  {item.notes && <p className="text-xs text-gray-300">{item.notes}</p>}
                </div>

                <div className="flex items-center gap-4 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleStartEditCheckIn(item)}
                    disabled={isSavingCheckIn || deletingCheckInId === item.id}
                    aria-label={`Editar check-in del ${item.date}`}
                    className="text-xs font-medium text-silver hover:text-accent hover:underline disabled:opacity-50"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteCheckIn(item.id)}
                    disabled={isSavingCheckIn || deletingCheckInId === item.id}
                    aria-label={`Eliminar check-in del ${item.date}`}
                    className="text-xs font-medium text-primary-light hover:underline disabled:opacity-50"
                  >
                    {deletingCheckInId === item.id ? 'Eliminando...' : 'Eliminar'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
