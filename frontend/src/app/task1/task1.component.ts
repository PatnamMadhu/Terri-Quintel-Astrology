import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
// Optional: You can use the ChartService from services/chart.service.ts instead of HttpClient directly
// import { ChartService, Chart } from '../services/chart.service';

// TODO: Task 1 - Implement this component
// Requirements:
// 1. Fetch astrological charts from the API endpoint: GET /api/charts
// 2. Display the charts in a visually appealing card layout
// 3. Each card should show:
//    - Chart name
//    - Birth date, time, and location
//    - Sun sign, Moon sign, and Rising sign
//    - List of planets with their signs and degrees
// 4. Add loading state while fetching data
// 5. Handle error states gracefully
// 6. Make it responsive for mobile devices
// 7. Add some styling to make it look modern and professional
//
// Note: A ChartService is available in services/chart.service.ts if you prefer to use it

interface Planet {
  sign: string;
  degree: number;
}

interface Chart {
  id: string;
  name: string;
  birthDate: string;
  birthTime: string;
  birthLocation: string;
  sunSign: string;
  moonSign: string;
  risingSign: string;
  planets: { [key: string]: Planet };
  notes?: string;
  formattedBirthDate?: string;
}
interface PlanetEntry {
  key: string;
  planet: Planet;
  index: number;
  total: number;
}

@Component({
  selector: 'app-task1',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="page-shell">
      <div class="header-bar">
        <div>
          <h1>Astrological Charts</h1>
          <p class="subtitle">
            High-fidelity natal chart profiles with visual astrology wheels and planetary breakdowns.
          </p>
        </div>
        <div class="header-stats" *ngIf="!loading && charts.length">
          <div class="stat-pill">
            <span class="stat-label">Total Charts</span>
            <span class="stat-value">{{ charts.length }}</span>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="state loading">
        <div class="spinner"></div>
        <p>Loading charts...</p>
      </div>

      <!-- Error -->
      <div *ngIf="!loading && error" class="state error">
        {{ error }}
      </div>

      <!-- Empty -->
      <div *ngIf="!loading && !error && charts.length === 0" class="state empty">
        No charts available yet.
      </div>

      <!-- Cards -->
      <div *ngIf="!loading && !error && charts.length > 0" class="cards-grid">
        <div
          class="chart-card"
          *ngFor="let chart of charts"
          (click)="toggleFlip(chart.id)"
        >
          <div class="card-inner" [class.flipped]="isFlipped(chart.id)">
            <!-- FRONT SIDE -->
            <div class="card-face card-front">
              <div class="card-top">
                <div class="info-block">
                  <h2>{{ chart.name }}</h2>
                  <p class="info-line">
                    📍 {{ chart.birthLocation }}
                  </p>
                  <p class="info-line">
                    {{ chart.formattedBirthDate || (chart.birthDate | date : 'MMM d, y') }}
                    • {{ chart.birthTime }}
                  </p>
                </div>

                <!-- Zodiac highlight chips -->
                <div class="zodiac-chips">
                  <div class="chip sun">
                    <span class="chip-label">Sun</span>
                    <span class="chip-value">
                      {{ chart.sunSign }}
                      <span class="chip-symbol">
                        {{ zodiacSymbols[chart.sunSign] || '' }}
                      </span>
                    </span>
                  </div>
                  <div class="chip moon">
                    <span class="chip-label">Moon</span>
                    <span class="chip-value">
                      {{ chart.moonSign }}
                      <span class="chip-symbol">
                        {{ zodiacSymbols[chart.moonSign] || '' }}
                      </span>
                    </span>
                  </div>
                  <div class="chip rising">
                    <span class="chip-label">Rising</span>
                    <span class="chip-value">
                      {{ chart.risingSign }}
                      <span class="chip-symbol">
                        {{ zodiacSymbols[chart.risingSign] || '' }}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <!-- Wheel + quick planets -->
              <div class="card-middle">
                <!-- Astrology wheel -->
                <div class="wheel-wrapper">
                  <div class="wheel">
                    <div class="wheel-inner">
                      <div
                        *ngFor="let entry of getPlanetEntries(chart)"
                        class="planet-dot"
                        [ngStyle]="getOrbitPositionStyle(entry.index, entry.total)"
                        [title]="entry.key | titlecase"
                      >
                        <span>
                          {{ getPlanetEmoji(entry.key) }}
                        </span>
                      </div>
                    </div>
                    <div class="wheel-center">
                      <span>{{ zodiacSymbols[chart.sunSign] || '★' }}</span>
                    </div>
                  </div>
                  <p class="wheel-caption">
                    Planetary positions around the chart.
                  </p>
                </div>

                <!-- Compact planet list -->
                <div class="mini-planets">
                  <h3>Key Planets</h3>
                  <div
                    *ngFor="let entry of getPlanetEntries(chart) | slice:0:5"
                    class="mini-row"
                  >
                    <span class="mini-planet-name">
                      {{ getPlanetEmoji(entry.key) }} {{ entry.key | titlecase }}
                    </span>
                    <span class="mini-planet-sign">
                      {{ entry.planet.sign }}
                    </span>
                    <span class="mini-planet-degree">
                      {{ entry.planet.degree }}°
                    </span>
                  </div>
                  <p class="mini-footnote">
                    Tap card to flip for full planetary breakdown →
                  </p>
                </div>
              </div>

              <!-- Notes -->
              <div class="card-bottom">
                <p class="notes">
                  <strong>Notes:</strong>
                  {{ chart.notes || 'No notes added yet for this chart.' }}
                </p>
              </div>
            </div>

            <!-- BACK SIDE -->
            <div class="card-face card-back">
              <div class="back-header">
                <h2>{{ chart.name }}</h2>
                <p>Full planetary positions</p>
              </div>

              <div class="planet-table">
                <div class="planet-head">
                  <span>Planet</span>
                  <span>Sign</span>
                  <span>Degree</span>
                </div>
                <div
                  class="planet-row"
                  *ngFor="let entry of getPlanetEntries(chart)"
                >
                  <span class="planet-main">
                    {{ getPlanetEmoji(entry.key) }}
                    <span class="planet-label">
                      {{ entry.key | titlecase }}
                    </span>
                  </span>
                  <span>{{ entry.planet.sign }}</span>
                  <span>{{ entry.planet.degree }}°</span>
                </div>
              </div>

              <div class="back-footer">
                <span>Tap to flip back</span>
              </div>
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
      background: radial-gradient(circle at top, #1f2937 0, #020617 45%, #020617 100%);
      color: #e5e7eb;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif;
    }

    .page-shell {
      max-width: 1220px;
      margin: 0 auto;
      padding: 2.5rem 1.5rem 3rem;
    }

    .header-bar {
      display: flex;
      justify-content: space-between;
      gap: 1.25rem;
      margin-bottom: 2rem;
      align-items: flex-start;
    }

    .header-bar h1 {
      font-size: clamp(1.8rem, 3vw, 2.4rem);
      font-weight: 600;
      margin-bottom: 0.25rem;
    }

    .subtitle {
      font-size: 0.95rem;
      max-width: 32rem;
      color: #9ca3af;
    }

    .header-stats {
      display: flex;
      gap: 0.75rem;
    }

    .stat-pill {
      padding: 0.65rem 0.9rem;
      border-radius: 999px;
      border: 1px solid rgba(148, 163, 184, 0.6);
      background: rgba(15, 23, 42, 0.85);
      display: flex;
      flex-direction: column;
      min-width: 110px;
    }

    .stat-label {
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #9ca3af;
    }

    .stat-value {
      font-weight: 600;
      font-size: 1.1rem;
    }

    .state {
      text-align: center;
      margin-top: 3rem;
    }

    .state.loading p {
      margin-top: 0.75rem;
    }

    .state.error {
      color: #fecaca;
    }

    .state.empty {
      color: #9ca3af;
    }

    .spinner {
      width: 36px;
      height: 36px;
      border-radius: 999px;
      border: 3px solid rgba(148, 163, 184, 0.4);
      border-top-color: #e5e7eb;
      margin: 0 auto;
      animation: spin 0.9s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 1.6rem;
    }

    .chart-card {
      perspective: 1200px;
      cursor: pointer;
    }

    .card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      transition: transform 0.65s cubic-bezier(0.23, 1, 0.32, 1);
    }

    .card-inner.flipped {
      transform: rotateY(180deg);
    }

    .card-face {
      position: relative;
      backface-visibility: hidden;
      border-radius: 1.3rem;
      padding: 1.4rem 1.5rem 1.3rem;
      border: 1px solid rgba(148, 163, 184, 0.5);
      background: radial-gradient(circle at top left, #020617, #020617 40%, #020617 100%);
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.8);
      min-height: 270px;
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .card-front {
      position: relative;
      z-index: 2;
    }

    .card-back {
      position: absolute;
      inset: 0;
      transform: rotateY(180deg);
      z-index: 3;
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }

    .info-block h2 {
      font-size: 1.1rem;
      font-weight: 600;
      margin-bottom: 0.2rem;
    }

    .info-line {
      font-size: 0.85rem;
      color: #9ca3af;
    }

    .zodiac-chips {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      min-width: 130px;
    }

    .chip {
      border-radius: 999px;
      padding: 0.35rem 0.7rem;
      display: flex;
      flex-direction: column;
      border: 1px solid rgba(148, 163, 184, 0.7);
      background: rgba(15, 23, 42, 0.9);
      font-size: 0.75rem;
    }

    .chip-label {
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #9ca3af;
      font-size: 0.7rem;
    }

    .chip-value {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      font-weight: 600;
      margin-top: 0.1rem;
    }

    .chip-symbol {
      font-size: 1rem;
    }

    .chip.sun {
      border-color: rgba(250, 204, 21, 0.8);
      background: radial-gradient(circle at top left, rgba(250, 204, 21, 0.25), #020617);
    }

    .chip.moon {
      border-color: rgba(59, 130, 246, 0.8);
      background: radial-gradient(circle at top left, rgba(59, 130, 246, 0.22), #020617);
    }

    .chip.rising {
      border-color: rgba(236, 72, 153, 0.8);
      background: radial-gradient(circle at top left, rgba(236, 72, 153, 0.22), #020617);
    }

    .card-middle {
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.2fr);
      gap: 1rem;
    }

    .wheel-wrapper {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.4rem;
    }

    .wheel {
      position: relative;
      width: 150px;
      height: 150px;
      border-radius: 999px;
      background: conic-gradient(
        from 0deg,
        rgba(59, 130, 246, 0.18),
        rgba(236, 72, 153, 0.2),
        rgba(250, 204, 21, 0.18),
        rgba(96, 165, 250, 0.2),
        rgba(59, 130, 246, 0.18)
      );
      border: 1px solid rgba(148, 163, 184, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .wheel-inner {
      position: absolute;
      inset: 10px;
      border-radius: 999px;
      border: 1px dashed rgba(148, 163, 184, 0.7);
      animation: spinWheel 30s linear infinite;
    }

    @keyframes spinWheel {
      to {
        transform: rotate(360deg);
      }
    }

    .planet-dot {
      position: absolute;
      left: 50%;
      top: 50%;
      transform-origin: center;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(148, 163, 184, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.9rem;
    }

    .wheel-center {
      position: relative;
      z-index: 2;
      width: 54px;
      height: 54px;
      border-radius: 999px;
      background: radial-gradient(circle at top, #facc15, #ea580c);
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid rgba(15, 23, 42, 0.9);
      box-shadow: 0 0 15px rgba(250, 204, 21, 0.9);
      color: #1f2937;
      font-size: 1.4rem;
    }

    .wheel-caption {
      font-size: 0.75rem;
      color: #9ca3af;
      text-align: center;
      max-width: 200px;
    }

    .mini-planets {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      font-size: 0.8rem;
    }

    .mini-planets h3 {
      font-size: 0.85rem;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: #9ca3af;
    }

    .mini-row {
      display: grid;
      grid-template-columns: 1.4fr 1fr 0.6fr;
      gap: 0.25rem;
      padding: 0.25rem 0.3rem;
      border-radius: 0.45rem;
      background: rgba(15, 23, 42, 0.85);
    }

    .mini-planet-name {
      font-weight: 500;
    }

    .mini-planet-sign {
      color: #e5e7eb;
    }

    .mini-planet-degree {
      text-align: right;
      color: #9ca3af;
    }

    .mini-footnote {
      font-size: 0.7rem;
      color: #6b7280;
      margin-top: 0.25rem;
    }

    .card-bottom .notes {
      font-size: 0.8rem;
      color: #d1d5db;
    }

    .card-bottom strong {
      color: #e5e7eb;
    }

    /* BACK FACE */
    .back-header h2 {
      font-size: 1.05rem;
      font-weight: 600;
      margin-bottom: 0.1rem;
    }

    .back-header p {
      font-size: 0.8rem;
      color: #9ca3af;
    }

    .planet-table {
      margin-top: 0.75rem;
      border-radius: 0.9rem;
      border: 1px solid rgba(55, 65, 81, 0.9);
      background: rgba(15, 23, 42, 0.96);
      overflow: hidden;
      font-size: 0.8rem;
      max-height: 230px;
      display: flex;
      flex-direction: column;
    }

    .planet-head,
    .planet-row {
      display: grid;
      grid-template-columns: 1.5fr 1fr 0.7fr;
      gap: 0.2rem;
      padding: 0.35rem 0.7rem;
    }

    .planet-head {
      background: rgba(15, 23, 42, 0.98);
      border-bottom: 1px solid rgba(55, 65, 81, 0.95);
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #9ca3af;
    }

    .planet-row:nth-child(odd) {
      background: rgba(15, 23, 42, 0.96);
    }

    .planet-row:nth-child(even) {
      background: rgba(15, 23, 42, 0.9);
    }

    .planet-main {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      font-weight: 500;
    }

    .planet-label {
      font-size: 0.8rem;
    }

    .back-footer {
      margin-top: 0.75rem;
      font-size: 0.75rem;
      color: #9ca3af;
      text-align: right;
    }

    /* Responsive */
    @media (max-width: 900px) {
      .header-bar {
        flex-direction: column;
      }

      .card-middle {
        grid-template-columns: 1fr;
      }

      .wheel-wrapper {
        align-items: flex-start;
      }
    }

    @media (max-width: 640px) {
      .page-shell {
        padding-inline: 1rem;
      }
    }
  `]
})
export class Task1Component implements OnInit {
  charts: Chart[] = [];
  loading = true;
  error: string | null = null;

  // Simple zodiac symbols for nice visuals
  zodiacSymbols: Record<string, string> = {
    Aries: '♈',
    Taurus: '♉',
    Gemini: '♊',
    Cancer: '♋',
    Leo: '♌',
    Virgo: '♍',
    Libra: '♎',
    Scorpio: '♏',
    Sagittarius: '♐',
    Capricorn: '♑',
    Aquarius: '♒',
    Pisces: '♓'
  };

  private flippedCards = new Set<string>();

  constructor(private http: HttpClient) { }

  ngOnInit(): void {
    this.fetchCharts();
  }

  fetchCharts(): void {
    this.loading = true;
    this.error = null;

    this.http.get<any>('/api/charts').subscribe({
      next: (response) => {
        this.charts = response?.data || [];
        this.loading = false;
      },
      error: () => {
        this.error = 'Failed to fetch charts. Please try again.';
        this.loading = false;
      }
    });
  }

  getPlanetEntries(chart: Chart): PlanetEntry[] {
    const entries = Object.entries(chart.planets || {});
    const total = entries.length || 1;
    return entries.map(([key, planet], index) => ({
      key,
      planet,
      index,
      total
    }));
  }

  getOrbitPositionStyle(index: number, total: number): any {
    const angle = (index / total) * 360;
    const radius = 55; // px from center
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
    const key = name.toLowerCase();
    switch (key) {
      case 'sun': return '☉';
      case 'moon': return '☽';
      case 'mercury': return '☿';
      case 'venus': return '♀';
      case 'mars': return '♂';
      case 'jupiter': return '♃';
      case 'saturn': return '♄';
      case 'uranus': return '♅';
      case 'neptune': return '♆';
      case 'pluto': return '♇';
      default: return '★';
    }
  }

  toggleFlip(id: string): void {
    if (this.flippedCards.has(id)) {
      this.flippedCards.delete(id);
    } else {
      this.flippedCards.add(id);
    }
  }

  isFlipped(id: string): boolean {
    return this.flippedCards.has(id);
  }
}
