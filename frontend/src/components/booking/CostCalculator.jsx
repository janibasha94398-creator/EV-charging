import { useState } from 'react';
import { Calculator, Info } from 'lucide-react';
import { calculateChargingCost, formatCurrency } from '../../utils/format';

export default function CostCalculator({ defaultPrice = 10, defaultUnits = 20, compact = false }) {
  const [units, setUnits] = useState(defaultUnits);
  const [price, setPrice] = useState(defaultPrice);
  const total = calculateChargingCost(units, price);

  return (
    <div className={`card ${compact ? 'p-4' : 'p-6'}`}>
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-ink">Charging Cost Calculator</h3>
          <p className="text-xs text-ink-secondary">Total Cost = Electricity (kWh) × Price per kWh</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label-text">Estimated Units (kWh)</label>
          <input
            type="number"
            min="0.5"
            max="300"
            step="0.5"
            className="input-field"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
        </div>
        <div>
          <label className="label-text">Price per kWh (₹)</label>
          <input
            type="number"
            min="1"
            max="200"
            step="0.5"
            className="input-field"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between rounded-xl border border-brand-border bg-brand-soft px-4 py-3">
        <div>
          <p className="text-xs font-medium text-brand-dark">Estimated Total Amount</p>
          <p className="text-[11px] text-ink-secondary">
            {Number(units) || 0} kWh × {formatCurrency(price)}/kWh
          </p>
        </div>
        <p className="text-2xl font-bold text-brand-dark">{formatCurrency(total)}</p>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] text-ink-secondary">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
        This is an estimate. Final billing is based on units recorded after charging (manual provider entry unless smart meter verified).
      </p>
    </div>
  );
}
