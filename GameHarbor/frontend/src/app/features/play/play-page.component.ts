import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { BibliotecaItem } from '../../core/api/api.models';
import { BibliotecaService } from '../../core/api/api.services';
import { findExternalGame } from './external-games';

interface Encounter {
  lane: number;
  y: number;
  bonus: boolean;
}

const themes = new Map([
  ['Nimbus Runner', { sky: '#193d78', craft: '#a8e9ff', bonus: 'nubes' }],
  ['Skyforge Arena', { sky: '#542b52', craft: '#ffd492', bonus: 'runas' }],
  ['Pixel Horizonte', { sky: '#235448', craft: '#b9f987', bonus: 'gemas' }],
  ['Orbital Tactics', { sky: '#29266a', craft: '#9bbaff', bonus: 'cápsulas' }],
  ['Indie Nova', { sky: '#5a2a51', craft: '#ffc1ed', bonus: 'fragmentos' }],
  ['Abisal Aurora', { sky: '#10434d', craft: '#71f0df', bonus: 'perlas' }],
  ['Solstice Drift', { sky: '#643526', craft: '#ffc06d', bonus: 'celdas de energía' }],
]);
const defaultTheme = { sky: '#243962', craft: '#c2dcff', bonus: 'cristales' };
const width = 480;
const height = 320;
const playerY = 278;

@Component({
  selector: 'app-play-page',
  imports: [RouterLink],
  templateUrl: './play-page.component.html',
  styleUrl: './play-page.component.css',
})
export class PlayPageComponent {
  protected readonly game = signal<BibliotecaItem | undefined>(undefined);
  protected readonly externalGame = computed(() => findExternalGame(this.game()?.titulo));
  protected readonly status = signal<'loading' | 'ready' | 'running' | 'over' | 'unavailable' | 'error'>('loading');
  protected readonly score = signal(0);
  protected theme = defaultTheme;

  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('board');
  private readonly destroyRef = inject(DestroyRef);
  private readonly library = inject(BibliotecaService);
  private frame = 0;
  private lastTime = 0;
  private spawnTime = 0;
  private lane = 1;
  private encounters: Encounter[] = [];

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(
      switchMap(params => {
        cancelAnimationFrame(this.frame);
        this.game.set(undefined);
        this.status.set('loading');
        return this.library.listar().pipe(
          map(items => ({ game: items.find(item => item.juegoId === Number(params.get('id'))), failed: false })),
          catchError(() => of({ game: undefined, failed: true })),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe({
      next: ({ game, failed }) => {
        this.game.set(game);
        this.theme = themes.get(game?.titulo ?? '') ?? defaultTheme;
        this.status.set(failed ? 'error' : game ? 'ready' : 'unavailable');
      },
    });
    this.destroyRef.onDestroy(() => cancelAnimationFrame(this.frame));
  }

  protected start(): void {
    this.lane = 1;
    this.lastTime = 0;
    this.spawnTime = .4;
    this.encounters = [];
    this.score.set(0);
    this.status.set('running');
    this.canvas()?.nativeElement.focus();
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  }

  protected move(direction: number): void {
    if (this.status() === 'running') {
      this.lane = Math.min(2, Math.max(0, this.lane + direction));
    }
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  }

  private readonly tick = (now: number): void => {
    const elapsed = this.lastTime ? Math.min((now - this.lastTime) / 1000, .04) : 0;
    this.lastTime = now;
    this.spawnTime -= elapsed;
    if (this.spawnTime <= 0) {
      this.encounters.push({ lane: Math.floor(Math.random() * 3), y: -16, bonus: Math.random() < .44 });
      this.spawnTime = Math.max(.38, .9 - this.score() * .015);
    }

    for (const item of this.encounters) {
      item.y += elapsed * Math.min(265, 145 + this.score() * 4);
      if (item.lane === this.lane && Math.abs(item.y - playerY) < 24) {
        if (!item.bonus) {
          this.status.set('over');
          this.draw();
          return;
        }
        this.score.update(points => points + 1);
        item.y = height + 20;
      }
    }
    this.encounters = this.encounters.filter(item => item.y < height + 16);
    this.draw();
    this.frame = requestAnimationFrame(this.tick);
  };

  private draw(): void {
    const ctx = this.canvas()?.nativeElement.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = this.theme.sky;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#ffffff55';
    ctx.setLineDash([8, 12]);
    for (const x of [160, 320]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const item of this.encounters) {
      const x = 80 + item.lane * 160;
      ctx.fillStyle = item.bonus ? '#ffdc7a' : '#ff7e89';
      if (item.bonus) {
        ctx.beginPath();
        ctx.arc(x, item.y, 11, 0, 2 * Math.PI);
        ctx.fill();
      } else {
        ctx.fillRect(x - 16, item.y - 12, 32, 24);
      }
    }
    const x = 80 + this.lane * 160;
    ctx.fillStyle = this.theme.craft;
    ctx.beginPath();
    ctx.moveTo(x, playerY - 16);
    ctx.lineTo(x + 15, playerY + 12);
    ctx.lineTo(x - 15, playerY + 12);
    ctx.closePath();
    ctx.fill();
  }
}

