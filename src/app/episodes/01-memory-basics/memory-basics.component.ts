import { ChangeDetectionStrategy, Component, OnDestroy, signal } from '@angular/core';
import { DevtoolsPanelComponent } from '../../shared/devtools-panel/devtools-panel.component';
import { EpisodeSectionComponent } from '../../shared/episode-section/episode-section.component';
import { EpisodeShellComponent } from '../../shared/episode-shell/episode-shell.component';
import { StepsPanelComponent } from '../../shared/steps-panel/steps-panel.component';

interface MemoryBlock {
  readonly id: number;
  readonly payload: number[];
}

const BLOCK_PAYLOAD_SIZE = 20_000;
const BLOCKS_PER_CLICK = 25;

function allocateBlocks(count: number, startId: number): MemoryBlock[] {
  return Array.from({ length: count }, (_, index) => ({
    id: startId + index,
    payload: new Array(BLOCK_PAYLOAD_SIZE).fill(0),
  }));
}

const retainedStore: MemoryBlock[] = [];

@Component({
  selector: 'aml-memory-basics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    EpisodeShellComponent,
    EpisodeSectionComponent,
    StepsPanelComponent,
    DevtoolsPanelComponent,
  ],
  templateUrl: './memory-basics.component.html',
  styleUrl: './memory-basics.component.scss',
})
export class MemoryBasicsComponent implements OnDestroy {
  private releasableBlocks: MemoryBlock[] = [];
  private nextId = 0;

  protected readonly releasableCount = signal(0);
  protected readonly retainedCount = signal(retainedStore.length);

  protected readonly reproductionSteps: readonly string[] = [
    'Abre este episodio con Chrome DevTools conectado.',
    'Abre el panel Memory y toma una heap snapshot con la etiqueta "start".',
    'Haz clic varias veces en "Asignar objetos" dentro de Objetos liberables.',
    'Haz clic en "Liberar referencia" y luego usa el control "Collect garbage" del panel Memory.',
    'Toma una segunda heap snapshot y compárala con "start".',
    'Repite la misma secuencia con el panel Objetos retenidos, pero haz clic en "Borrar referencia de retención" solo cuando quieras reiniciar la demostración.',
  ];

  protected readonly verificationSteps: readonly string[] = [
    'Toma una heap snapshot antes de asignar cualquier objeto retenido.',
    'Haz clic en "Asignar objetos" dentro de Objetos retenidos y toma otra snapshot.',
    'Ejecuta garbage collection y toma una tercera snapshot sin borrar la referencia de retención: los objetos deberían seguir presentes.',
    'Haz clic en "Borrar referencia de retención", ejecuta garbage collection de nuevo y toma una cuarta snapshot: los objetos deberían haber desaparecido.',
    'Usa la vista de comparación de snapshots para confirmar el número de instancias de MemoryBlock en lugar de confiar solo en los contadores de la página.',
  ];

  protected readonly devtoolsChecklist: readonly string[] = [
    'Panel Memory → Heap snapshot',
    'Compara dos snapshots usando la vista "Comparison"',
    'Filtra una snapshot por nombre de clase ("MemoryBlock") para encontrar los objetos asignados',
    'Usa "Collect garbage" (el icono de papelera) antes de tomar una snapshot en la que quieras confiar',
    'Selecciona un objeto e inspecciona sus retainers para ver qué lo mantiene con vida',
  ];

  protected allocateReleasable(): void {
    this.releasableBlocks = [
      ...this.releasableBlocks,
      ...allocateBlocks(BLOCKS_PER_CLICK, this.nextId),
    ];
    this.nextId += BLOCKS_PER_CLICK;
    this.releasableCount.set(this.releasableBlocks.length);
  }

  protected releaseReleasable(): void {
    this.releasableBlocks = [];
    this.releasableCount.set(0);
  }

  protected allocateRetained(): void {
    retainedStore.push(...allocateBlocks(BLOCKS_PER_CLICK, this.nextId));
    this.nextId += BLOCKS_PER_CLICK;
    this.retainedCount.set(retainedStore.length);
  }

  protected clearRetained(): void {
    retainedStore.length = 0;
    this.retainedCount.set(0);
  }

  ngOnDestroy(): void {
    this.releaseReleasable();
    this.clearRetained();
  }
}
