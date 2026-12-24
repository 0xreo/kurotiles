'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  LayoutGrid,
  SquarePlus,
} from 'lucide-react';
import { AuthUser } from '../types/kurotiles';
import { normalizeHandle, validateHandle } from '../lib/validation';
import {
  BENTO_TEMPLATES,
  BentoTemplate,
  getTemplateById,
  getTemplateShowcaseBySlug,
  PROFESSION_OPTIONS,
  ProfessionOptionId,
  TemplateFieldValues,
  TemplatePreviewCell,
} from '../lib/templates';
import { checkHandleAvailability, CreateProfileSeed } from '../services/profileService';
import { KurotilesLogo } from './KurotilesLogo';

interface OnboardingWizardProps {
  currentUser: AuthUser;
  prefillHandle: string;
  prefillTemplate?: string;
  onComplete: (handle: string, seed?: CreateProfileSeed) => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
}

type HandleStatus = 'idle' | 'checking' | 'available' | 'invalid';

const TOTAL_STEPS = 5;

function getPreviewSpanClass(size: TemplatePreviewCell['size']): string {
  switch (size) {
    case '2x2':
      return 'col-span-2 row-span-2';
    case '2x1':
      return 'col-span-2 row-span-1';
    case '1x2':
      return 'col-span-1 row-span-2';
    case '4x1':
      return 'col-span-4 row-span-1';
    default:
      return 'col-span-1 row-span-1';
  }
}

function TemplateMiniPreview({ cells }: { cells: TemplatePreviewCell[] }) {
  return (
    <div
      className="w-full h-[136px] rounded-[16px] bg-[#FAFAFB] dark:bg-[#18181D] border border-black/6 dark:border-white/[0.08] p-2.5 grid grid-cols-4 auto-rows-[36px] gap-1.5 overflow-hidden"
      aria-hidden="true"
    >
      {cells.map((cell) => {
        const isDark = cell.kind === 'dark';
        const isPhoto = cell.kind === 'photo';
        return (
          <div
            key={cell.id}
            style={{ backgroundColor: cell.color }}
            className={`${getPreviewSpanClass(cell.size)} rounded-[8px] border border-black/6 flex flex-col justify-between p-1.5 overflow-hidden relative`}
          >
            {isPhoto ? (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-200 via-zinc-300/80 to-zinc-400/70" />
            ) : null}
            {cell.kind === 'map' ? (
              <div className="absolute inset-0 bg-[#E6F4EA]">
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-blue-500 border border-white shadow-xs" />
              </div>
            ) : null}
            <div className="relative flex items-center justify-between gap-1">
              <span
                className={`w-2 h-2 rounded-[2.5px] ${
                  isDark ? 'bg-white/30' : isPhoto ? 'bg-white/80' : 'bg-black/15'
                }`}
              />
            </div>
            {cell.label ? (
              <span
                className={`relative text-[8.5px] font-bold leading-[1.15] truncate ${
                  isDark ? 'text-white' : isPhoto ? 'text-zinc-900' : 'text-zinc-700'
                }`}
              >
                {cell.label}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function OnboardingWizard({
  currentUser,
  prefillHandle,
  prefillTemplate = '',
  onComplete,
  onSignOut,
  onBackHome,
}: OnboardingWizardProps) {
  const preselectedTemplate = useMemo(() => {
    if (!prefillTemplate) {
      return undefined;
    }
    const showcase = getTemplateShowcaseBySlug(prefillTemplate);
    return showcase ? getTemplateById(showcase.id) : getTemplateById(prefillTemplate);
  }, [prefillTemplate]);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [rawHandle, setRawHandle] = useState(prefillHandle);
  const [handleStatus, setHandleStatus] = useState<HandleStatus>('idle');
  const [handleError, setHandleError] = useState('');
  const [profession, setProfession] = useState<ProfessionOptionId>(
    preselectedTemplate?.profession ?? 'developer'
  );
  const [customProfession, setCustomProfession] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    preselectedTemplate?.id ?? 'developer'
  );
  const [fieldValues, setFieldValues] = useState<TemplateFieldValues>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submittingRef = useRef<boolean>(false);

  const normalizedHandle = normalizeHandle(rawHandle);
  const activeTemplate: BentoTemplate = useMemo(
    () => BENTO_TEMPLATES.find((item) => item.id === selectedTemplateId) || BENTO_TEMPLATES[0],
    [selectedTemplateId]
  );

  useEffect(() => {
    if (prefillHandle) {
      setRawHandle(prefillHandle);
    }
  }, [prefillHandle]);

  useEffect(() => {
    if (preselectedTemplate) {
      setProfession(preselectedTemplate.profession);
      setSelectedTemplateId(preselectedTemplate.id);
    }
  }, [preselectedTemplate]);

  useEffect(() => {
    const trimmed = rawHandle.trim();
    if (!trimmed) {
      setHandleStatus('idle');
      setHandleError('');
      return;
    }

    const validation = validateHandle(rawHandle);
    if (!validation.valid) {
      setHandleStatus('invalid');
      setHandleError(validation.reason || 'Choose a valid username.');
      return;
    }

    let active = true;
    setHandleStatus('checking');
    setHandleError('');

    const timer = window.setTimeout(() => {
      void checkHandleAvailability(normalizedHandle).then((result) => {
        if (!active) {
          return;
        }
        if (result.available) {
          setHandleStatus('available');
          setHandleError('');
        } else {
          setHandleStatus('invalid');
          setHandleError(result.reason || 'This username is already taken');
        }
      });
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [rawHandle, normalizedHandle]);

  useEffect(() => {
    setSubmitError(null);
  }, [step]);

  async function handleStartBlank() {
    if (submittingRef.current || handleStatus !== 'available' || isSubmitting) {
      return;
    }
    submittingRef.current = true;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await onComplete(normalizedHandle);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create your page.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function handleFinishTemplate(skipValues: boolean) {
    if (submittingRef.current || handleStatus !== 'available' || isSubmitting) {
      return;
    }
    submittingRef.current = true;
    setSubmitError(null);
    setIsSubmitting(true);
    try {
      const built = activeTemplate.build(
        normalizedHandle,
        skipValues ? {} : fieldValues,
        profession === 'other' ? customProfession : undefined
      );
      await onComplete(normalizedHandle, built);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to create your page.');
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const cardWidthClass =
    step === 4
      ? 'max-w-[780px]'
      : step === 2 || step === 3 || step === 5
        ? 'max-w-[600px]'
        : 'max-w-[500px]';

  return (
    <div className="min-h-screen w-full bg-[#FAFAFB] dark:bg-[#09090B] flex flex-col items-center justify-center px-5 py-20 relative">
      <button
        type="button"
        onClick={onBackHome}
        className="absolute top-6 left-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Home</span>
      </button>

      <button
        type="button"
        onClick={() => void onSignOut()}
        className="absolute top-6 right-6 text-[13px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
      >
        Log out
      </button>

      <div className={`w-full ${cardWidthClass} transition-all duration-300`}>
        <div className="rounded-[28px] bg-white dark:bg-[#131316] border border-black/6 dark:border-white/[0.08] shadow-[0_20px_56px_rgba(0,0,0,0.06)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <KurotilesLogo size="sm" />
              <span className="text-[12.5px] font-semibold text-zinc-400 dark:text-zinc-500 tabular-nums">
                Step {step} of {TOTAL_STEPS}
              </span>
            </div>

            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4 | 5)}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span className="text-[12px] text-zinc-400 dark:text-zinc-500 truncate max-w-[180px]">
                {currentUser.email}
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  index <= step ? 'bg-[#6C7CFF]' : 'bg-zinc-100 dark:bg-white/[0.08]'
                }`}
              />
            ))}
          </div>

          <div className="mt-7">
            <AnimatePresence mode="wait">
              {step === 1 ? (
                <motion.form
                  key="step-1"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (handleStatus === 'available') {
                      setStep(2);
                    }
                  }}
                >
                  <h1 className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F0F11] dark:text-zinc-50">
                    Confirm your handle
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-zinc-500 dark:text-zinc-400">
                    Pick the unique link where your Kurotiles page will live. You can edit it now.
                  </p>

                  <div className="mt-6">
                    <label htmlFor="onboarding-handle" className="sr-only">
                      Your username
                    </label>
                    <div
                      className={`flex items-center rounded-[16px] border bg-[#FAFAFB] dark:bg-[#18181D] px-4 py-1.5 transition-colors focus-within:bg-white dark:focus-within:bg-[#1C1C22] ${
                        handleStatus === 'invalid'
                          ? 'border-rose-300 focus-within:border-rose-500 dark:border-rose-500/50 dark:focus-within:border-rose-400'
                          : handleStatus === 'available'
                            ? 'border-emerald-400 focus-within:border-emerald-500 dark:border-emerald-500/50 dark:focus-within:border-emerald-400'
                            : 'border-zinc-200 focus-within:border-[#6C7CFF] dark:border-white/12 dark:focus-within:border-[#6366F1]'
                      }`}
                    >
                      <span className="text-[15.5px] font-semibold text-[#0F0F11] dark:text-zinc-300 select-none shrink-0">
                        kurotiles.app/
                      </span>
                      <input
                        id="onboarding-handle"
                        type="text"
                        value={rawHandle}
                        onChange={(event) => setRawHandle(event.target.value.toLowerCase())}
                        placeholder="username"
                        autoFocus
                        autoComplete="off"
                        spellCheck={false}
                        className="w-full py-2.5 bg-transparent text-[15.5px] font-semibold text-[#0F0F11] dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 placeholder:font-normal focus:outline-none"
                      />
                      {handleStatus === 'available' ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 shrink-0" aria-hidden="true" />
                      ) : null}
                    </div>

                    <div className="min-h-[24px] mt-2.5 text-[13px]">
                      {handleStatus === 'invalid' ? (
                        <p role="alert" className="inline-flex items-center gap-1.5 font-medium text-rose-600 dark:text-rose-400">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{handleError}</span>
                        </p>
                      ) : null}
                      {handleStatus === 'idle' ? (
                        <p className="text-zinc-400 dark:text-zinc-500">
                          3–24 characters: lowercase letters, numbers, hyphens, or underscores.
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={handleStatus !== 'available'}
                    className="mt-5 w-full py-3.5 px-5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[15px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.24)] transition-all disabled:opacity-40 disabled:shadow-none cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.form>
              ) : null}

              {step === 2 ? (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <h1 className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F0F11] dark:text-zinc-50">
                    How would you like to start?
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-zinc-500 dark:text-zinc-400">
                    Creating <span className="font-semibold text-zinc-900 dark:text-zinc-100">kurotiles.app/{normalizedHandle}</span>
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleStartBlank()}
                      className="text-left rounded-[22px] bg-[#FAFAFB] hover:bg-white dark:bg-[#18181D] dark:hover:bg-[#1E1E24] border border-black/8 hover:border-zinc-900 dark:border-white/[0.08] dark:hover:border-white/25 p-6 transition-all shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-[0_10px_24px_rgba(0,0,0,0.06)] dark:shadow-none cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed flex flex-col justify-between min-h-[188px] group"
                    >
                      <span className="w-11 h-11 rounded-[14px] bg-white dark:bg-white/10 border border-black/6 dark:border-white/10 text-zinc-900 dark:text-zinc-100 inline-flex items-center justify-center group-hover:scale-105 transition-transform">
                        <SquarePlus className="w-5 h-5" />
                      </span>
                      <div className="mt-6">
                        <p className="text-[16px] font-bold tracking-[-0.015em] text-[#0F0F11] dark:text-zinc-50">
                          Start with a blank canvas
                        </p>
                        <p className="mt-1.5 text-[13px] leading-[1.5] text-zinc-500 dark:text-zinc-400">
                          Jump straight into the editor and build your grid tile by tile.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setStep(preselectedTemplate ? 5 : 3)}
                      className="text-left rounded-[22px] bg-[#F4F6FF] hover:bg-[#EEF2FF] dark:bg-indigo-500/12 dark:hover:bg-indigo-500/18 border border-[#6C7CFF]/25 hover:border-[#6C7CFF] dark:border-indigo-500/30 dark:hover:border-indigo-400 p-6 transition-all shadow-[0_2px_8px_rgba(108,124,255,0.08)] hover:shadow-[0_10px_24px_rgba(108,124,255,0.16)] dark:shadow-none cursor-pointer flex flex-col justify-between min-h-[188px] group"
                    >
                      <span className="w-11 h-11 rounded-[14px] bg-[#6C7CFF] text-white inline-flex items-center justify-center group-hover:scale-105 transition-transform">
                        <LayoutGrid className="w-5 h-5" />
                      </span>
                      <div className="mt-6">
                        <p className="text-[16px] font-bold tracking-[-0.015em] text-[#0F0F11] dark:text-zinc-50">
                          {preselectedTemplate
                            ? `Use ${preselectedTemplate.name}`
                            : 'Pick from a template'}
                        </p>
                        <p className="mt-1.5 text-[13px] leading-[1.5] text-zinc-600 dark:text-zinc-300">
                          {preselectedTemplate
                            ? 'Customize your selected template and launch your page.'
                            : 'Start with a handcrafted layout tailored to your craft and tweak it.'}
                        </p>
                      </div>
                    </button>
                  </div>

                  {submitError ? (
                    <div className="mt-4 text-center">
                      <p role="alert" className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
                        {submitError}
                      </p>
                    </div>
                  ) : null}
                </motion.div>
              ) : null}

              {step === 3 ? (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <h1 className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F0F11] dark:text-zinc-50">
                    What best describes you?
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-zinc-500 dark:text-zinc-400">
                    We will show readymade grid templates tailored to your work.
                  </p>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {PROFESSION_OPTIONS.map((option) => {
                      const active = option.id === profession;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => {
                            setProfession(option.id);
                            if (option.id !== 'other') {
                              const match = BENTO_TEMPLATES.find(
                                (item) => item.profession === option.id
                              );
                              if (match) {
                                setSelectedTemplateId(match.id);
                              }
                            }
                          }}
                          className={`text-left rounded-[16px] border px-4 py-3.5 transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            active
                              ? 'bg-[#0F0F11] text-white border-[#0F0F11] dark:bg-white dark:text-zinc-950 dark:border-white shadow-sm'
                              : 'bg-[#FAFAFB] hover:bg-white text-[#0F0F11] border-black/8 hover:border-black/20 dark:bg-[#18181D] dark:hover:bg-[#1E1E24] dark:text-zinc-100 dark:border-white/[0.08] dark:hover:border-white/20'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[14.5px] font-bold leading-snug">{option.label}</p>
                            <p
                              className={`text-[12px] mt-0.5 ${
                                active
                                  ? 'text-zinc-300 dark:text-zinc-600'
                                  : 'text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              {option.subtitle}
                            </p>
                          </div>
                          {active ? (
                            <Check className="w-4 h-4 text-white dark:text-zinc-950 shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence initial={false}>
                    {profession === 'other' ? (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4">
                          <label htmlFor="custom-profession" className="block text-[13px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
                            Your role or profession
                          </label>
                          <input
                            id="custom-profession"
                            type="text"
                            value={customProfession}
                            onChange={(event) => setCustomProfession(event.target.value)}
                            placeholder="e.g., Architect, Musician, Researcher"
                            autoFocus
                            className="w-full px-4 py-3 rounded-[14px] bg-[#FAFAFB] focus:bg-white dark:bg-[#18181D] dark:focus:bg-[#1C1C22] border border-zinc-200 focus:border-[#6C7CFF] dark:border-white/12 dark:focus:border-[#6366F1] text-[14.5px] text-[#0F0F11] dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
                          />
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>

                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="mt-6 w-full py-3.5 px-5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[15px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.24)] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              ) : null}

              {step === 4 ? (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <h1 className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F0F11] dark:text-zinc-50">
                    Pick a readymade template
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-zinc-500 dark:text-zinc-400">
                    Every tile can be dragged, resized, recolored, or replaced once you open the editor.
                  </p>

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {BENTO_TEMPLATES.map((template) => {
                      const active = template.id === activeTemplate.id;
                      return (
                        <button
                          key={template.id}
                          type="button"
                          onClick={() => setSelectedTemplateId(template.id)}
                          className={`text-left rounded-[22px] border p-3.5 transition-all cursor-pointer flex flex-col gap-3 ${
                            active
                              ? 'bg-white dark:bg-[#1C1C22] border-[#6C7CFF] ring-2 ring-[#6C7CFF]/20 shadow-[0_12px_28px_rgba(108,124,255,0.14)]'
                              : 'bg-[#FAFAFB] hover:bg-white border-black/8 hover:border-black/20 dark:bg-[#18181D] dark:hover:bg-[#1C1C22] dark:border-white/[0.08] dark:hover:border-white/20'
                          }`}
                        >
                          <TemplateMiniPreview cells={template.preview} />
                          <div className="px-1 pb-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[15px] font-bold tracking-[-0.015em] text-[#0F0F11] dark:text-zinc-50">
                                {template.name}
                              </p>
                              {active ? (
                                <span className="w-5 h-5 rounded-full bg-[#6C7CFF] text-white inline-flex items-center justify-center shrink-0">
                                  <Check className="w-3 h-3" />
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-[12.5px] leading-[1.45] text-zinc-500 dark:text-zinc-400">
                              {template.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="mt-6 w-full py-3.5 px-5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[15px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.24)] transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              ) : null}

              {step === 5 ? (
                <motion.form
                  key="step-5"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleFinishTemplate(false);
                  }}
                >
                  <h1 className="text-[26px] sm:text-[28px] font-extrabold tracking-[-0.03em] text-[#0F0F11] dark:text-zinc-50">
                    Customize your template
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-zinc-500 dark:text-zinc-400">
                    Optional — fill any fields you want for <span className="font-semibold text-zinc-900 dark:text-zinc-100">{activeTemplate.name}</span>. Blank fields keep clean defaults.
                  </p>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {activeTemplate.fields.map((field) => {
                      const val = fieldValues[field.key] || '';
                      const placeholder =
                        field.key === 'bio' && profession === 'other' && customProfession.trim()
                          ? `${customProfession.trim()}. Sharing selected work & links.`
                          : field.placeholder;
                      return (
                        <div
                          key={field.key}
                          className={
                            field.type === 'textarea' || field.key === 'displayName'
                              ? 'sm:col-span-2'
                              : ''
                          }
                        >
                          <label
                            htmlFor={`tpl-field-${field.key}`}
                            className="block text-[12.5px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1"
                          >
                            {field.label}
                          </label>
                          {field.type === 'textarea' ? (
                            <textarea
                              id={`tpl-field-${field.key}`}
                              rows={2}
                              value={val}
                              onChange={(event) =>
                                setFieldValues((prev) => ({
                                  ...prev,
                                  [field.key]: event.target.value,
                                }))
                              }
                              placeholder={placeholder}
                              className="w-full px-3.5 py-2.5 rounded-[13px] bg-[#FAFAFB] focus:bg-white dark:bg-[#18181D] dark:focus:bg-[#1C1C22] border border-zinc-200 focus:border-[#6C7CFF] dark:border-white/12 dark:focus:border-[#6366F1] text-[14px] text-[#0F0F11] dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none transition-colors resize-none"
                            />
                          ) : (
                            <input
                              id={`tpl-field-${field.key}`}
                              type="text"
                              value={val}
                              onChange={(event) =>
                                setFieldValues((prev) => ({
                                  ...prev,
                                  [field.key]: event.target.value,
                                }))
                              }
                              placeholder={placeholder}
                              autoComplete="off"
                              className="w-full px-3.5 py-2.5 rounded-[13px] bg-[#FAFAFB] focus:bg-white dark:bg-[#18181D] dark:focus:bg-[#1C1C22] border border-zinc-200 focus:border-[#6C7CFF] dark:border-white/12 dark:focus:border-[#6366F1] text-[14px] text-[#0F0F11] dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none transition-colors"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {submitError ? (
                    <div className="mt-4 text-center">
                      <p role="alert" className="text-[12.5px] font-medium text-rose-600 dark:text-rose-400">
                        {submitError}
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-col gap-2.5">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 px-5 rounded-[14px] bg-[#6C7CFF] hover:bg-[#5B6CF0] text-white text-[15px] font-semibold shadow-[0_10px_24px_rgba(108,124,255,0.24)] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isSubmitting ? 'Creating your page...' : 'Create my KuroTile'}
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleFinishTemplate(true)}
                      className="w-full py-2.5 px-5 rounded-[12px] text-[13.5px] font-semibold text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.06] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Skip for now
                    </button>
                  </div>
                </motion.form>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
