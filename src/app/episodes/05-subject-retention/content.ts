export const reproductionSteps: readonly string[] = [
  'Abre esta página con Chrome DevTools conectado y selecciona el panel Memory.',
  'Toma una heap snapshot de referencia.',
  'Confirma que esta instancia está suscrita a SubjectRetentionService.events$ (la suscripción ocurre automáticamente al entrar).',
  'Haz clic varias veces en "Emitir valor" y observa cómo esta instancia recibe cada valor.',
  'Haz clic en "Navegar fuera (Home)", espera un momento y luego usa la navegación superior para volver a este episodio.',
  'Repite los pasos anteriores varias veces: crea una nueva instancia, emite algunos valores y navega fuera de nuevo.',
  'Desde la instancia más reciente, haz clic en "Emitir valor" una vez más y lee el registro de actividad — si instancias anteriores también reciben ese valor después de haber navegado fuera de ellas, eso merece una mirada más de cerca.',
  'Usa el control "Collect garbage" del panel Memory y luego toma otra heap snapshot.',
  'Compara las dos snapshots.',
];

export const verificationSteps: readonly string[] = [
  'Repite los pasos de reproducción anteriores tanto en la página con el Leak como en la Fixed.',
  'En la página Fixed, confirma que el registro de actividad deja de agregar entradas para una instancia poco después de navegar fuera de ella, incluso después de emitir más valores desde una instancia nueva.',
  'Toma heap snapshots antes y después de varios ciclos de suscribirse/navegar fuera/volver en cada página, forzando garbage collection antes de cada snapshot en la que quieras confiar.',
  'Filtra cada snapshot por nombre de clase (SubjectRetentionLeakComponent / SubjectRetentionFixedComponent) y compara el número de instancias entre las dos páginas.',
  'Confirma que las instancias antiguas del componente fixed ya no aparecen después de suficientes idas y vueltas y una garbage collection forzada, mientras que las instancias leak antiguas sí lo hacen.',
];

export const devtoolsChecklist: readonly string[] = [
  'Panel Memory → Heap snapshot, tomada antes y después de varios ciclos de navegar fuera/volver',
  '"Collect garbage" (icono de papelera) antes de cualquier snapshot en la que quieras confiar',
  'Filtra una snapshot por nombre de clase (por ejemplo, SubjectRetentionLeakComponent) para encontrar instancias retenidas',
  'Compara dos snapshots usando la vista "Comparison"',
  'Selecciona una instancia retenida e inspecciona sus retainers para rastrear la cadena de referencias hasta el Subject de SubjectRetentionService',
];
