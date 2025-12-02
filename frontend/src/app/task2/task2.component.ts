import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
// Optional: You can use the ChartService from services/chart.service.ts instead of HttpClient directly
// import { ChartService, Chart, CalculateChartRequest } from '../services/chart.service';

// TODO: Task 2 - Implement this component
// Requirements:
// 1. Create a form with the following fields:
//    - Birth Date (date picker)
//    - Birth Time (time input)
//    - Birth Location (text input)
// 2. Validate all fields are required
// 3. On form submission, send POST request to /api/charts/calculate
// 4. Display the calculated chart result in a nice format
// 5. Show loading state during API call
// 6. Handle errors appropriately
// 7. Reset form after successful submission
// 8. Add form validation messages
// 9. Make the form responsive and user-friendly
//
// Note: A ChartService is available in services/chart.service.ts if you prefer to use it
interface Planet {
  sign: string;
  degree: number;
}

interface ChartResult {
  id: number;
  name: string;
  birthDate: string;
  birthTime: string;
  birthLocation: string;
  sunSign: string;
  moonSign: string;
  risingSign: string;
  planets: { [key: string]: Planet };
}

@Component({
  selector: 'app-task2',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `

    <!-- COSMIC BACKDROP -->
    <div class="cosmic-bg"></div>
    <div class="shooting-stars"></div>

    <div class="page-shell">

      <!-- HEADER -->
      <div class="header">
        <h1>Birth Chart Calculator</h1>
        <p class="subtitle">
          Enter your birth information to generate a cosmic natal chart.
        </p>
      </div>

      <!-- FORM -->
      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-box">

        <!-- BIRTH DATE -->
        <div class="form-group" (click)="openPicker(dateInput)">
          <label>Birth Date</label>
          <div class="input-box">
            <input
              #dateInput
              type="date"
              formControlName="birthDate"
              (click)="openPicker(dateInput)"
            />
          </div>
        </div>
        <p class="error" *ngIf="isInvalid('birthDate')">Birth Date is required.</p>

        <!-- BIRTH TIME -->
        <div class="form-group" (click)="openPicker(timeInput)">
          <label>Birth Time</label>
          <div class="input-box">
            <input
              #timeInput
              type="time"
              formControlName="birthTime"
              (click)="openPicker(timeInput)"
            />
          </div>
        </div>
        <p class="error" *ngIf="isInvalid('birthTime')">Birth Time is required.</p>

        <!-- LOCATION -->
        <div class="form-group" (click)="locationInput.focus()">
          <label>Birth Location</label>
          <div class="input-box">
            <input
              #locationInput
              type="text"
              formControlName="birthLocation"
              placeholder="City, Country"
              (click)="$event.stopPropagation()"
            />
          </div>
        </div>
        <p class="error" *ngIf="isInvalid('birthLocation')">Birth Location is required.</p>

        <button type="submit" class="submit-btn" [disabled]="loading || form.invalid">
          {{ loading ? 'Calculating...' : 'Calculate Chart' }}
        </button>

        <p class="error-msg" *ngIf="apiError">{{ apiError }}</p>

      </form>

      <!-- RESULT CARD -->
      <div *ngIf="result" class="result-card">

        <!-- TOP INFO -->
        <div class="result-top">
          <div class="info-block">
            <h2>{{ result.name }}</h2>
            <p class="info-line">📍 {{ result.birthLocation }}</p>
            <p class="info-line">
  {{ result.birthDate | date:'MMM d, y' }} • {{ result.birthTime }}
</p>

          </div>

          <div class="zodiac-chips">
            <div class="chip sun">
              <span class="chip-label">Sun</span>
              <span class="chip-value">
                {{ result.sunSign }}
                <span class="chip-symbol">{{ zodiacSymbols[result.sunSign] }}</span>
              </span>
            </div>
            <div class="chip moon">
              <span class="chip-label">Moon</span>
              <span class="chip-value">
                {{ result.moonSign }}
                <span class="chip-symbol">{{ zodiacSymbols[result.moonSign] }}</span>
              </span>
            </div>
            <div class="chip rising">
              <span class="chip-label">Rising</span>
              <span class="chip-value">
                {{ result.risingSign }}
                <span class="chip-symbol">{{ zodiacSymbols[result.risingSign] }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- SECTION HEADER -->
        <div class="section-title">WHEEL • PLANET GRID</div>

        <!-- GRID LAYOUT -->
        <div class="wheel-grid-layout">

          <!-- WHEEL -->
          <div class="wheel-wrapper">
            <div class="wheel">
              <div class="wheel-inner">
                <div
                  *ngFor="let entry of getPlanetEntries()"
                  class="planet-dot"
                  [ngStyle]="getOrbitPositionStyle(entry.index, entry.total)"
                >
                  <span>{{ getPlanetEmoji(entry.key) }}</span>
                </div>
              </div>
              <div class="wheel-center">
                <span>{{ zodiacSymbols[result.sunSign] }}</span>
              </div>
            </div>
            <p class="wheel-caption">Animated astrology wheel</p>
          </div>

          <!-- PLANET GRID -->
          <div class="planet-table">
            <div class="planet-head">
              <span>Planet</span>
              <span>Sign</span>
              <span>Degree</span>
            </div>

            <div *ngFor="let entry of getPlanetEntries()" class="planet-row">
              <span class="planet-main">
                {{ getPlanetEmoji(entry.key) }}
                <span class="planet-label">{{ entry.key | titlecase }}</span>
              </span>
              <span>{{ entry.planet.sign }}</span>
              <span>{{ entry.planet.degree }}°</span>
            </div>
          </div>

        </div>

      </div>
    </div>

  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      color: #e5e7eb;
      font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      position: relative;
      overflow-x: hidden;
      background: radial-gradient(circle at top, #020617 0, #020617 55%, #000 100%);
    }

    /* ---------------- COSMIC BACKGROUND ---------------- */
    .cosmic-bg {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background:
        radial-gradient(circle at 20% 10%, rgba(59,130,246,0.25), transparent 55%),
        radial-gradient(circle at 80% 20%, rgba(236,72,153,0.22), transparent 55%),
        radial-gradient(circle at 50% 80%, rgba(56,189,248,0.18), transparent 60%);
      z-index: 0;
      overflow: hidden;
    }

    .cosmic-bg::before {
      content: "";
      position: absolute;
      top: 50%;
      left: 50%;
      width: 1200px;
      height: 1200px;
      border-radius: 50%;
      background: radial-gradient(circle at 30% 30%, #3b82f6, #1e3a8a 45%, #020617 70%);
      filter: blur(35px) brightness(0.85);
      transform: translate(-50%, -50%);
      animation: planetMove 55s linear infinite;
      opacity: 0.35;
    }

    @keyframes planetMove {
      0% { transform: translate(-50%, -50%) rotate(0deg); }
      100% { transform: translate(-50%, -50%) rotate(360deg); }
    }

    /* ---------------- SHOOTING STARS ---------------- */
    .shooting-stars {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background-image:
        radial-gradient(2px 2px at 100px 300px, #fff, transparent),
        radial-gradient(2px 2px at 400px 120px, #fff, transparent),
        radial-gradient(2px 2px at 800px 200px, #fff, transparent),
        radial-gradient(2px 2px at 1200px 500px, #fff, transparent);
      animation: starsMove 14s linear infinite;
      opacity: 0.55;
      z-index: 1;
    }

    @keyframes starsMove {
      from { transform: translateX(0); }
      to { transform: translateX(-420px); }
    }

    /* ---------------- PAGE CONTENT ---------------- */
    .page-shell {
      max-width: 900px;
      margin: 0 auto;
      padding: 2.5rem 1rem 4rem;
      position: relative;
      z-index: 5;
    }

    .header h1 {
      font-size: 2.1rem;
      font-weight: 600;
      margin-bottom: 0.3rem;
    }

    .subtitle {
      color: #94a3b8;
      font-size: 0.95rem;
      margin-bottom: 1.8rem;
      max-width: 26rem;
    }

    /* ---------------- FORM ---------------- */
    .form-box {
      background: rgba(15, 23, 42, 0.78);
      padding: 1.6rem 1.4rem;
      border-radius: 1.1rem;
      border: 1px solid rgba(148, 163, 184, 0.45);
      margin-bottom: 2.2rem;
      backdrop-filter: blur(6px);
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.55);
    }

    .form-group {
      margin-bottom: 1rem;
      cursor: text;
    }

    label {
      margin-bottom: 0.35rem;
      display: block;
      font-size: 0.85rem;
      color: #cbd5f5;
    }

    .input-box {
      background: #0f172a;
      border-radius: 0.8rem;
      border: 1px solid #475569;
      padding: 0.55rem 0.75rem;
      cursor: text;
      transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
    }

    .input-box:hover {
      border-color: #7dd3fc;
      box-shadow: 0 0 0 1px #0ea5e9, 0 0 20px #0ea5e955;
      background: #020617;
    }

    .input-box input {
      width: 100%;
      background: transparent;
      border: none;
      outline: none;
      color: #e5e7eb;
      font-size: 0.95rem;
      font-family: inherit;
      cursor: text;
    }

    .input-box input::placeholder {
      color: #64748b;
    }

    .submit-btn {
      width: 100%;
      padding: 0.8rem 1rem;
      background: linear-gradient(90deg, #3b82f6, #8b5cf6);
      border-radius: 0.9rem;
      border: none;
      color: #f9fafb;
      font-size: 0.98rem;
      font-weight: 500;
      cursor: pointer;
      margin-top: 0.6rem;
      transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
      box-shadow: 0 14px 30px rgba(59, 130, 246, 0.4);
    }

    .submit-btn:hover:not(:disabled) {
      transform: translateY(-1px);
      filter: brightness(1.05);
      box-shadow: 0 18px 40px rgba(59, 130, 246, 0.55);
    }

    .submit-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
      box-shadow: none;
    }

    .error {
      font-size: 0.78rem;
      color: #f97373;
      margin-top: 0.15rem;
    }

    .error-msg {
      color: #fecaca;
      margin-top: 0.7rem;
      font-size: 0.85rem;
    }

    /* ---------------- RESULT CARD ---------------- */
    .result-card {
      background: rgba(15, 23, 42, 0.92);
      border-radius: 1.3rem;
      padding: 1.6rem 1.4rem 1.7rem;
      border: 1px solid rgba(148, 163, 184, 0.55);
      box-shadow: 0 16px 45px rgba(0, 0, 0, 0.7);
    }

    .result-top {
      display: flex;
      justify-content: space-between;
      gap: 1.2rem;
      margin-bottom: 1.2rem;
      align-items: flex-start;
    }

    .info-block h2 {
      font-size: 1.25rem;
      font-weight: 600;
      margin-bottom: 0.3rem;
    }

    .info-line {
      color: #94a3b8;
      font-size: 0.86rem;
    }

    /* ---------------- CHIPS ---------------- */
    .zodiac-chips {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
      min-width: 150px;
    }

    .chip {
      padding: 0.4rem 0.7rem;
      border-radius: 999px;
      background: rgba(30, 41, 59, 0.7);
      border: 1px solid rgba(148, 163, 184, 0.5);
      font-size: 0.78rem;
    }

    .chip.sun { border-color: #facc15; }
    .chip.moon { border-color: #60a5fa; }
    .chip.rising { border-color: #f472b6; }

    .chip-label {
      text-transform: uppercase;
      letter-spacing: 0.09em;
      font-size: 0.68rem;
      color: #94a3b8;
      display: block;
      margin-bottom: 0.05rem;
    }

    .chip-value {
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 0.25rem;
    }

    .chip-symbol {
      font-size: 1rem;
    }

    /* ---------------- SECTION HEADER ---------------- */
    .section-title {
      text-align: center;
      margin-top: 0.8rem;
      font-size: 0.78rem;
      letter-spacing: 0.22em;
      color: #9ca3af;
      margin-bottom: 1.1rem;
      text-transform: uppercase;
    }

    /* ---------------- GRID LAYOUT ---------------- */
    .wheel-grid-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2rem;
      align-items: flex-start;
    }

    /* ---------------- WHEEL ---------------- */
    .wheel-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .wheel {
      width: 190px;
      height: 190px;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.65);
      background: conic-gradient(#8b5cf633, #3b82f655, #facc1533, #8b5cf633);
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 30px rgba(56, 189, 248, 0.35);
    }

    .wheel-inner {
      position: absolute;
      inset: 12px;
      border-radius: 999px;
      border: 1px dashed rgba(148, 163, 184, 0.7);
      animation: rotateWheel 30s linear infinite;
    }

    @keyframes rotateWheel {
      100% { transform: rotate(360deg); }
    }

    .planet-dot {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 22px;
      height: 22px;
      background: #0f172a;
      border: 1px solid #94a3b8;
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.88rem;
      box-shadow: 0 0 7px rgba(148, 163, 184, 0.7);
    }

    .wheel-center {
      width: 58px;
      height: 58px;
      border-radius: 999px;
      background: radial-gradient(circle, #facc15, #eab308);
      color: #1e293b;
      font-size: 1.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 15px #facc15aa;
      z-index: 2;
    }

    .wheel-caption {
      margin-top: 0.5rem;
      font-size: 0.75rem;
      color: #94a3b8;
      text-align: center;
    }

    /* ---------------- PLANET TABLE ---------------- */
    .planet-table {
      border: 1px solid rgba(71, 85, 105, 0.7);
      border-radius: 0.95rem;
      overflow: hidden;
      background: rgba(15, 23, 42, 0.96);
      font-size: 0.83rem;
    }

    .planet-head,
    .planet-row {
      display: grid;
      grid-template-columns: 1.4fr 1fr 0.6fr;
      padding: 0.45rem 0.75rem;
      column-gap: 0.3rem;
    }

    .planet-head {
      background: #020617;
      font-size: 0.7rem;
      text-transform: uppercase;
      color: #94a3b8;
      letter-spacing: 0.08em;
    }

    .planet-row:nth-child(even) {
      background: #111827;
    }

    .planet-row:nth-child(odd) {
      background: #020617;
    }

    .planet-main {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      font-weight: 500;
    }

    .planet-label {
      font-size: 0.8rem;
    }

    /* ---------------- RESPONSIVE ---------------- */
    @media (max-width: 768px) {
      .wheel-grid-layout {
        grid-template-columns: 1fr;
      }

      .result-top {
        flex-direction: column;
        align-items: flex-start;
      }

      .zodiac-chips {
        flex-direction: row;
        flex-wrap: wrap;
      }

      .wheel {
        width: 180px;
        height: 180px;
      }
    }

    @media (max-width: 480px) {
      .page-shell {
        padding-inline: 0.9rem;
      }

      .form-box,
      .result-card {
        padding-inline: 1.1rem;
      }
    }
  `]
})
export class Task2Component {
  form: FormGroup;
  loading = false;
  apiError: string | null = null;
  result: ChartResult | null = null;

  zodiacSymbols: Record<string, string> = {
    Aries: '♈', Taurus: '♉', Gemini: '♊', Cancer: '♋', Leo: '♌',
    Virgo: '♍', Libra: '♎', Scorpio: '♏', Sagittarius: '♐',
    Capricorn: '♑', Aquarius: '♒', Pisces: '♓'
  };

  constructor(private fb: FormBuilder, private http: HttpClient) {
    this.form = this.fb.group({
      birthDate: ['', Validators.required],
      birthTime: ['', Validators.required],
      birthLocation: ['', Validators.required],
    });
  }

  isInvalid(field: string) {
    const c = this.form.get(field);
    return c?.touched && c.invalid;
  }

  openPicker(input: HTMLInputElement) {
    // Make full field click open native picker where supported
    const anyInput = input as any;
    if (anyInput.showPicker) {
      anyInput.showPicker();
    } else {
      input.focus();
    }
  }

  getPlanetEntries() {
    if (!this.result) return [];
    const entries = Object.entries(this.result.planets || {});
    const total = entries.length || 1;
    return entries.map(([key, planet], index) => ({ key, planet, index, total }));
  }

  getOrbitPositionStyle(index: number, total: number) {
    const angle = (index / total) * 360;
    const radius = 55;
    return {
      transform: `
        translate(-50%, -50%)
        rotate(${angle}deg)
        translate(${radius}px)
        rotate(${-angle}deg)
      `
    };
  }

  getPlanetEmoji(name: string): string {
    const map: Record<string, string> = {
      sun: '☉', moon: '☽', mercury: '☿', venus: '♀',
      mars: '♂', jupiter: '♃', saturn: '♄',
      uranus: '♅', neptune: '♆', pluto: '♇'
    };
    return map[name.toLowerCase()] || '★';
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.apiError = null;

    this.http.post<any>('/api/charts/calculate', this.form.value).subscribe({
      next: (res) => {
        this.result = res?.data || null;
        this.loading = false;
        this.form.reset();
      },
      error: () => {
        this.apiError = 'Failed to calculate chart. Please try again.';
        this.loading = false;
      }
    });
  }
}
