import { Title } from "@radix-ui/react-dialog";
import { Minus, Plus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { equipmentProducts, type EquipmentProduct } from "@/content/eventaj/equipment";
import { InquiryPanel, actionClass } from "./inquiry-panel";
import { formatPrice, quoteEquipment } from "./inquiry-quote";
import type { EquipmentSelection } from "./inquiry-types";

function QuantityControl({ name, limits, quantity, onChange }: {
  name: string;
  limits: NonNullable<EquipmentProduct["quantity"]>;
  quantity: number;
  onChange: (quantity: number) => void;
}) {
  const [input, setInput] = useState<string | null>(null);
  const { min, max = Number.MAX_SAFE_INTEGER } = limits;
  const control = "grid size-11 shrink-0 place-items-center rounded-full hover:bg-[var(--ev-blush)] disabled:opacity-30";
  return (
    <div className="flex items-center rounded-full border border-[var(--ev-rule)]">
      <button type="button" className={control} disabled={quantity <= min} aria-label={`Zmanjšaj količino – ${name}`} onClick={() => onChange(quantity - 1)}>
        <Minus size={16} />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Količina – ${name}`}
        className="h-11 w-14 bg-transparent text-center text-base font-semibold tabular-nums"
        value={input ?? quantity}
        onFocus={(event) => event.target.select()}
        onChange={(event) => {
          const value = event.target.value;
          if (!/^\d*$/.test(value)) return;
          // Keep the text editable while typing through a minimum such as 50.
          setInput(value);
          onChange(Math.min(max, Math.max(min, Number(value))));
        }}
        onBlur={() => setInput(null)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
      />
      <button type="button" className={control} disabled={quantity >= max} aria-label={`Povečaj količino – ${name}`} onClick={() => onChange(quantity + 1)}>
        <Plus size={16} />
      </button>
    </div>
  );
}

export function EquipmentPicker({ selections, onConfirm, onClose }: {
  selections: EquipmentSelection[];
  onConfirm: (selections: EquipmentSelection[]) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(selections);
  const { items, total } = quoteEquipment(draft);
  const footer = (
    <div className="flex items-center justify-between gap-2">
      <div aria-live="polite" aria-atomic="true">
        <p className="text-xs text-[var(--ev-stone)]">Skupaj za opremo</p>
        <p className="ev-display ev-tabular mt-1 text-2xl">{formatPrice(total)}</p>
      </div>
      <button
        type="button"
        onClick={() => onConfirm(draft)}
        disabled={!draft.length && !selections.length}
        className={actionClass}
      >
        {draft.length || !selections.length ? "Potrdi izbiro" : "Odstrani vse"}
      </button>
    </div>
  );

  return (
    <InquiryPanel onClose={onClose} closeLabel="Zapri izbiro opreme" label="Oprema za dogodke" footer={footer}>
      <Title className="ev-display text-[30px] md:text-[36px]">Izberi <em>opremo</em></Title>
      <p className="mt-2 text-sm text-[var(--ev-stone)]">Količino lahko vpišeš ali spremeniš z gumboma.</p>
      <ul className="mt-4 divide-y divide-[var(--ev-rule)]">
        {equipmentProducts.map((product) => {
          const item = items.find((entry) => entry.product.id === product.id);
          const limits = product.quantity;
          const photo = product.images[0];
          return (
            <li key={product.id} className="py-4">
              <div className="flex items-center gap-3">
                {photo && <Image src={photo.src} alt="" width={64} height={64} className="size-14 shrink-0 rounded-[10px] object-cover sm:size-16" />}
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-semibold leading-tight">{product.name}</h3>
                  <p className="mt-1 text-xs text-[var(--ev-stone)]">
                    {item?.details || `${product.priceLabel} ${product.priceSubtitle}`}
                    {product.shippingPrice && ` · pošiljanje ${formatPrice(product.shippingPrice)}`}
                  </p>
                  {item && <p className="mt-1 text-sm font-medium">{formatPrice(item.price)}</p>}
                </div>
                {item ? (
                  <button
                    type="button"
                    className="grid size-11 shrink-0 place-items-center rounded-full text-[var(--ev-stone)] hover:bg-[var(--ev-porcelain)]"
                    aria-label={`Odstrani – ${product.name}`}
                    onClick={() => setDraft(draft.filter((entry) => entry.productId !== product.id))}
                  >
                    <Trash2 size={18} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="grid size-11 shrink-0 place-items-center rounded-full border border-[var(--ev-rule)] hover:bg-[var(--ev-porcelain)]"
                    aria-label={`Dodaj – ${product.name}`}
                    onClick={() => setDraft([...draft, { productId: product.id, quantity: limits?.defaultValue ?? 1 }])}
                  >
                    <Plus size={19} />
                  </button>
                )}
              </div>
              {item && limits && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[var(--ev-stone)]">
                    {limits.min}{limits.max ? `–${limits.max}` : "+"} {limits.unit}
                  </span>
                  <QuantityControl
                    name={product.name}
                    limits={limits}
                    quantity={item.quantity}
                    onChange={(quantity) => setDraft(draft.map((entry) =>
                      entry.productId === product.id ? { ...entry, quantity } : entry
                    ))}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </InquiryPanel>
  );
}
