"use client";

import { Title } from "@radix-ui/react-dialog";
import { ArrowRight, Check } from "lucide-react";
import { useId } from "react";
import { RequiredMark } from "./inquiry-fields";
import { InquiryPanel, actionClass } from "./inquiry-panel";
import { InquiryStepContact, InquiryStepDetails, InquiryStepService } from "./inquiry-steps";
import { InquirySummary } from "./inquiry-summary";
import type { InquiryData } from "./inquiry-types";
import { useInquiryForm } from "./use-inquiry-form";

export function InquiryDialog({
  open,
  onClose,
  initialData,
}: {
  open: boolean;
  onClose: () => void;
  initialData?: Partial<InquiryData>;
}) {
  const formId = useId();
  const { changing, setChanging, step, data, quote, submitted, loading, error, update, canNext, goTo, submit, honeypotField } =
    useInquiryForm(open, initialData);

  if (!open) return null;

  if (submitted) {
    return (
      <InquiryPanel onClose={onClose} label="Povpraševanje poslano">
        <div className="mx-auto max-w-md py-12 text-center">
          <div className="mx-auto mb-6 grid size-14 place-items-center rounded-full bg-[var(--ev-blush)]">
            <Check size={26} />
          </div>
          <Title className="ev-display text-4xl">Hvala za povpraševanje!</Title>
          <p className="mt-5 leading-relaxed text-[var(--ev-stone)] [overflow-wrap:anywhere]">
            Ponudbo prejmeš na <strong>{data.email}</strong> v naslednjih 24 urah.
          </p>
          <button type="button" onClick={onClose} className={actionClass + " mt-8"}>Zapri</button>
        </div>
      </InquiryPanel>
    );
  }

  const hint = !data.type ? "Izberi storitev ali opremo" : quote.serviceType === "equipment" ? "Izberi opremo" : quote.serviceType === "retroVideo" ? "Izberi dolžino filma" : "Izberi trajanje";
  const footer = (
    <>
      {error && <p role="alert" className="mb-3 text-sm text-[var(--ev-wine)]">{error}</p>}
      <div className="flex items-center justify-between gap-3">
        <div aria-live="polite" aria-atomic="true" className="min-w-0">
          {quote.ready && !changing ? (
            <>
              {quote.customPrice ? (
                <p className="font-semibold">{quote.priceLabel}</p>
              ) : (
                <>
                  <p className="text-xs text-[var(--ev-stone)]">Okvirna cena</p>
                  <p className="ev-display ev-tabular my-0.5 text-2xl">{quote.priceLabel}</p>
                </>
              )}
              <p className="text-xs text-[var(--ev-stone)]">{quote.serviceLabel}</p>
            </>
          ) : (
            <p className="text-sm text-[var(--ev-stone)]">{changing ? "Izberi drugo storitev ali opremo" : hint}</p>
          )}
        </div>
        <button form={formId} type="submit" disabled={!canNext || loading} className={actionClass}>
          {loading ? "Pošiljanje…" : step < 3 ? "Naprej" : (
            <span>Pošlji<span className="max-sm:sr-only"> povpraševanje</span></span>
          )}
          {!loading && <ArrowRight size={18} aria-hidden="true" />}
        </button>
      </div>
    </>
  );

  return (
    <InquiryPanel
      step={step}
      label={`Korak ${step} od 3`}
      onClose={onClose}
      onBack={step > 1 && !loading ? () => goTo(step === 3 ? 2 : 1) : undefined}
      footer={footer}
    >
      <form id={formId} onSubmit={submit}>
        {honeypotField}
        <Title className="ev-display text-[30px] md:text-[36px]">
          {step === 1 && (data.type && !changing ? <>Tvoje <em>povpraševanje</em></> : <>Izberi <em>storitev ali opremo</em></>)}
          {step === 2 && <>Kdaj in <em>kje</em> bo dogodek?</>}
          {step === 3 && <>Tvoji <em>kontaktni podatki</em></>}
        </Title>
        {!changing && <p className="mt-2 text-sm text-[var(--ev-stone)]">
          {step === 1 && "Pošlji povpraševanje in prejmi ponudbo v 24 urah."}
          {step === 2 && "Za izbrani datum in kraj preverimo razpoložljivost."}
          {step === 3 && "Ponudbo ti pošljemo po e-pošti v 24 urah."}
        </p>}
        {changing ? (
          <button type="button" className="mb-2 min-h-11 text-sm font-medium text-[var(--ev-wine)] underline underline-offset-4" onClick={() => setChanging(false)}>Prekliči spremembo</button>
        ) : (
          <p className="mb-5 mt-1 text-xs text-[var(--ev-stone)]">
            {(step !== 1 || data.type) && <><RequiredMark /> Obvezno polje</>}
          </p>
        )}

        {step === 1 && <InquiryStepService changing={changing} setChanging={setChanging} data={data} update={update} quote={quote} />}
        {step === 2 && <InquiryStepDetails data={data} update={update} />}
        {step === 3 && (
          <>
            <InquirySummary data={data} quote={quote} onEdit={goTo} />
            <InquiryStepContact data={data} update={update} />
          </>
        )}
      </form>
    </InquiryPanel>
  );
}
