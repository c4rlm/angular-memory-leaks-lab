export const reproductionSteps: readonly string[] = [
  'Abre esta página con Chrome DevTools conectado y selecciona el panel Memory.',
  'Toma una heap snapshot de referencia.',
  'Haz clic en "Iniciar timer" para arrancar el setInterval de esta instancia.',
  'Observa el contador de ticks durante unos segundos para confirmar que el timer está activo.',
  'Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la navegación superior para volver a este episodio.',
  'Repite los pasos anteriores varias veces: crea una nueva instancia y arranca su timer en cada vuelta.',
  'Lee el registro de actividad — los ticks registrados para una instancia después de haber navegado fuera de ella merecen una mirada más de cerca.',
  'Usa el control "Collect garbage" del panel Memory y luego toma otra heap snapshot.',
  'Compara las dos snapshots.',
];

export const verificationSteps: readonly string[] = [
  'Repite los pasos de reproducción anteriores tanto en la página con el Leak como en la Fixed.',
  'En la página Fixed, confirma que el registro de actividad deja de agregar ticks para una instancia poco después de navegar fuera de ella.',
  'Toma heap snapshots antes y después de varios ciclos de iniciar el timer, navegar fuera y volver en cada página, forzando garbage collection antes de cada snapshot en la que quieras confiar.',
  'Filtra cada snapshot por nombre de clase (TimerLeakComponent / TimerFixedComponent) y compara el número de instancias entre las dos páginas.',
  'Confirma que las instancias antiguas del componente fixed ya no aparecen después de suficientes idas y vueltas y una garbage collection forzada, mientras que las instancias leak antiguas sí lo hacen.',
];

export const devtoolsChecklist: readonly string[] = [
  'Panel Memory → Heap snapshot, tomada antes y después de varios ciclos de iniciar el timer, navegar fuera y volver',
  '"Collect garbage" (icono de papelera) antes de cualquier snapshot en la que quieras confiar',
  'Filtra una snapshot por nombre de clase (por ejemplo, TimerLeakComponent) para encontrar instancias retenidas',
  'Compara dos snapshots usando la vista "Comparison"',
  'Selecciona una instancia retenida e inspecciona sus retainers para rastrear la cadena de referencias hasta el callback del timer',
];
