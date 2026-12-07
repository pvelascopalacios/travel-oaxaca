import { Idioma } from './config';

/**
 * Textos legales: Aviso de privacidad y Términos de uso, en español e inglés.
 * Para cambiar un dato (fecha, correo, domicilio) edita las constantes de abajo; el texto las usa solo.
 * IMPORTANTE: pide a un abogado que revise estos textos antes de publicarlos.
 */
export const LEGAL_RESPONSABLE = 'Prudencio Velasco Palacios';
export const LEGAL_DOMICILIO = 'Calle 20 de Noviembre s/n, Col. La Guadalupe, Santiago Jamiltepec, Oaxaca, México';
export const LEGAL_CORREO = 'pvelascopalacios@gmail.com';
export const LEGAL_FECHA: Record<Idioma, string> = { es: '7 de diciembre de 2026', en: 'December 7, 2026' };
/** Misma versión que se guarda en `consentimiento.version_texto` cuando alguien acepta. Súbela cuando cambie el texto. */
export const LEGAL_VERSION = '2026-12';

export type Bloque =
  | { p: string }
  | { h3: string }
  | { ul: string[] }
  | { tabla: [string, string][]; cabecera: [string, string] };

export interface SeccionLegal {
  id: string;
  titulo: string;
  bloques: Bloque[];
}

export interface DocumentoLegal {
  titulo: string;
  descripcion: string;
  secciones: SeccionLegal[];
}

export type ClaveLegal = 'privacidad' | 'terminos';

const R = LEGAL_RESPONSABLE;
const D = LEGAL_DOMICILIO;
const C = LEGAL_CORREO;

/** Texto con **negritas**: la página lo parte en trozos, no usa innerHTML. */
const es: Record<ClaveLegal, DocumentoLegal> = {
  privacidad: {
    titulo: 'Aviso de privacidad',
    descripcion: 'Qué datos personales recabamos en Travel Oaxaca, para qué los usamos y cómo ejercer tus derechos.',
    secciones: [
      {
        id: 'responsable',
        titulo: '1. Quién es el responsable',
        bloques: [
          { p: `${R}, persona física (en adelante, «Travel Oaxaca»), con domicilio en ${D}, es responsable del tratamiento de tus datos personales. Para cualquier asunto de privacidad escríbenos a ${C}.` },
        ],
      },
      {
        id: 'datos',
        titulo: '2. Qué datos recabamos',
        bloques: [
          {
            cabecera: ['Cuándo', 'Datos'],
            tabla: [
              ['Al crear tu cuenta', 'Correo electrónico, nombre, contraseña (se guarda cifrada, nunca en texto legible), idioma y, si lo das, teléfono.'],
              ['Al usar la app o el sitio', 'Un identificador de tu dispositivo, la plataforma (Android, iOS o web), la versión de la app y, si aceptas avisos, el código de notificaciones.'],
              ['Al consultar negocios', 'Qué fichas ves y si tocas «llamar», «WhatsApp», «cómo llegar», guardar o compartir. Se cuentan para que cada negocio vea cuánto interés recibe; no se publican con tu nombre.'],
              ['Al buscar', 'El texto de la búsqueda, los filtros y una zona aproximada de unos 5 km (nunca tu ubicación exacta). Es anónimo y se conserva 12 meses.'],
              ['Cuando publicas', 'Reseñas, calificaciones, comentarios, fotos y listas. Aparecen con tu nombre de perfil si son públicas.'],
              ['Si das permiso de ubicación en la app', 'Tu posición, solo para mostrarte lugares cercanos.'],
              ['Si tienes un negocio', 'Datos de contacto de la persona que administra la ficha y los que escribas en ella.'],
            ],
          },
          { p: 'No pedimos datos personales sensibles (salud, religión, origen étnico, orientación sexual, etc.) ni datos bancarios dentro de la app o del sitio.' },
        ],
      },
      {
        id: 'finalidades',
        titulo: '3. Para qué usamos tus datos',
        bloques: [
          { h3: 'Finalidades necesarias' },
          {
            ul: [
              'Crear y mantener tu cuenta, y verificar tu correo.',
              'Guardar tus favoritos, listas y reseñas.',
              'Moderar el contenido publicado y atender reportes.',
              'Enviarte correos de servicio (verificación, recuperación de contraseña, avisos sobre tu cuenta).',
              'Mantener la seguridad del servicio y prevenir abusos.',
            ],
          },
          { h3: 'Finalidades que requieren tu consentimiento' },
          {
            ul: [
              '**Analítica:** medir cómo se usa Travel Oaxaca para mejorarlo.',
              '**Novedades:** enviarte recomendaciones, eventos o promociones.',
            ],
          },
          { p: 'Puedes aceptar o rechazar cada una, y cambiar de opinión cuando quieras. Si las rechazas, el servicio sigue funcionando igual.' },
        ],
      },
      {
        id: 'terceros',
        titulo: '4. Con quién compartimos tus datos',
        bloques: [
          { p: 'No vendemos tus datos. Los compartimos únicamente en estos casos:' },
          {
            ul: [
              '**Negocios:** si les escribes por el formulario de contacto, reciben lo que tú envías (nombre, teléfono o correo y mensaje).',
              '**Proveedores que nos prestan servicio** (alojamiento del sistema, envío de correos y almacenamiento de fotos). Solo tratan los datos para darnos ese servicio.',
              '**Autoridades,** cuando una ley o una orden fundada lo exija.',
            ],
          },
        ],
      },
      {
        id: 'derechos',
        titulo: '5. Tus derechos (ARCO)',
        bloques: [
          { p: `Tienes derecho a **acceder** a tus datos, **rectificarlos**, **cancelarlos** y **oponerte** a su uso. Puedes ejercerlos sin costo desde tu cuenta, en la sección de privacidad, o escribiendo a ${C}. Responderemos en los plazos que marca la ley.` },
          { p: 'También puedes retirar tu consentimiento o limitar el uso de tus datos por el mismo medio.' },
          { p: 'Si consideras que tu derecho no fue atendido, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno, autoridad en materia de protección de datos personales en posesión de particulares.' },
        ],
      },
      {
        id: 'eliminar',
        titulo: '6. Cómo eliminar tu cuenta',
        bloques: [
          { p: 'Puedes pedir que se elimine tu cuenta. Al hacerlo borramos tu correo, nombre y teléfono, y tu cuenta deja de poder entrar. Las reseñas y comentarios que hayas publicado se conservan sin tu nombre, para no alterar las calificaciones de los negocios.' },
        ],
      },
      {
        id: 'conservacion',
        titulo: '7. Cuánto tiempo conservamos tus datos',
        bloques: [
          {
            ul: [
              'Búsquedas: 12 meses.',
              'Cuenta y contenido: mientras tengas cuenta.',
              'Estadísticas de uso de los negocios: se conservan en forma de totales y se archivan con el tiempo.',
            ],
          },
        ],
      },
      {
        id: 'menores',
        titulo: '8. Menores de edad',
        bloques: [
          { p: 'Travel Oaxaca no está dirigido a menores de 18 años. Si crees que un menor creó una cuenta sin permiso de su madre, padre o tutor, avísanos y la eliminaremos.' },
        ],
      },
      {
        id: 'navegador',
        titulo: '9. Almacenamiento en tu navegador',
        bloques: [
          { p: 'Usamos el almacenamiento del navegador o de la app para recordar tu sesión, tu idioma y tus preferencias. No usamos cookies de publicidad de terceros ni herramientas de analítica externas.' },
        ],
      },
      {
        id: 'cambios',
        titulo: '10. Cambios a este aviso',
        bloques: [
          { p: 'Si cambiamos este aviso te lo diremos en el sitio y en la app, con la fecha de actualización. Si cambia para qué usamos tus datos, te pediremos de nuevo tu consentimiento.' },
        ],
      },
    ],
  },
  terminos: {
    titulo: 'Términos de uso',
    descripcion: 'Las reglas para usar Travel Oaxaca: cuentas, reseñas, negocios y responsabilidades.',
    secciones: [
      {
        id: 'que-es',
        titulo: '1. Qué es Travel Oaxaca',
        bloques: [
          { p: 'Travel Oaxaca es una guía digital de Oaxaca: lugares, eventos, rutas y negocios locales. Nosotros mostramos información; **no vendemos servicios, no hacemos reservaciones ni cobramos por los negocios.** Cuando contactas a un negocio, el trato es directo entre tú y él.' },
        ],
      },
      {
        id: 'aceptacion',
        titulo: '2. Aceptación',
        bloques: [{ p: 'Al usar el sitio o la app, o al crear una cuenta, aceptas estos términos y el aviso de privacidad. Si no estás de acuerdo, no uses el servicio.' }],
      },
      {
        id: 'cuenta',
        titulo: '3. Tu cuenta',
        bloques: [
          {
            ul: [
              'Debes tener 18 años o más y dar datos verdaderos.',
              'Eres responsable de tu contraseña y de lo que se haga con tu cuenta.',
              'Podemos suspender cuentas que incumplan estos términos.',
            ],
          },
        ],
      },
      {
        id: 'resenas',
        titulo: '4. Reseñas, fotos y comentarios',
        bloques: [
          {
            ul: [
              'Escribe solo sobre experiencias reales y con respeto.',
              'No se permite ofender, discriminar, amenazar, publicar datos de otras personas, hacer publicidad ni subir fotos que no sean tuyas o que muestren a otras personas sin su permiso.',
              'Las fotos y reseñas pasan por moderación y pueden tardar en aparecer o no publicarse.',
              'Sigues siendo dueño de lo que publicas, y nos das permiso gratuito y no exclusivo para mostrarlo en Travel Oaxaca y en las redes de Oaxaca Explora.',
              'Puedes editar o borrar tus reseñas cuando quieras.',
            ],
          },
        ],
      },
      {
        id: 'informacion',
        titulo: '5. Información de los negocios',
        bloques: [
          { p: 'Horarios, precios, servicios y fotos los capturan los propios negocios o nuestro equipo y pueden cambiar. Confirma siempre con el negocio antes de tu visita. No somos responsables por cambios o errores en esa información, pero puedes reportarla desde cada ficha.' },
          { p: 'Los resultados marcados como **«Patrocinado»** son espacios pagados por el negocio.' },
        ],
      },
      {
        id: 'negocios',
        titulo: '6. Si tienes un negocio',
        bloques: [
          {
            ul: [
              'Debes ser dueño o tener autorización para administrar la ficha, y mantener datos verdaderos.',
              'Los planes, precios y beneficios están en la página «Para negocios» y pueden cambiar con aviso previo.',
              'Las promociones de lanzamiento o periodos gratuitos pueden terminar; avisaremos la fecha de término.',
              'Podemos retirar fichas con información falsa, engañosa o que incumpla estos términos.',
            ],
          },
        ],
      },
      {
        id: 'uso',
        titulo: '7. Uso permitido',
        bloques: [{ p: 'No puedes copiar de forma masiva el contenido, intentar acceder a áreas que no son tuyas, enviar spam ni usar el servicio para fines ilegales.' }],
      },
      {
        id: 'propiedad',
        titulo: '8. Propiedad intelectual',
        bloques: [{ p: `El nombre Travel Oaxaca, el logotipo, el diseño y el software son de ${R}. El contenido editorial de Oaxaca Explora es de sus autores. No puedes usarlos sin permiso por escrito.` }],
      },
      {
        id: 'responsabilidad',
        titulo: '9. Límites de responsabilidad',
        bloques: [{ p: 'Ofrecemos el servicio «tal como está». Haremos lo posible por mantenerlo disponible y correcto, pero no garantizamos que no tenga errores ni interrupciones, ni somos responsables por lo que ocurra en tus visitas o compras con los negocios, ni por daños que no podamos controlar. Esto no limita los derechos que la ley te dé como consumidor.' }],
      },
      {
        id: 'cambios',
        titulo: '10. Cambios y terminación',
        bloques: [{ p: 'Podemos actualizar estos términos y te avisaremos en el sitio y en la app. Puedes dejar de usar Travel Oaxaca y eliminar tu cuenta cuando quieras.' }],
      },
      {
        id: 'ley',
        titulo: '11. Ley aplicable y contacto',
        bloques: [{ p: `Estos términos se rigen por las leyes de México. Para cualquier controversia, las partes se someten a los tribunales de Oaxaca, Oaxaca. Contacto: ${C}.` }],
      },
    ],
  },
};

const en: Record<ClaveLegal, DocumentoLegal> = {
  privacidad: {
    titulo: 'Privacy notice',
    descripcion: 'What personal data Travel Oaxaca collects, why we use it, and how to exercise your rights.',
    secciones: [
      {
        id: 'responsable',
        titulo: '1. Who is responsible',
        bloques: [
          { p: `${R}, an individual (hereafter “Travel Oaxaca”), domiciled at ${D}, is responsible for processing your personal data. For any privacy matter, write to ${C}.` },
        ],
      },
      {
        id: 'datos',
        titulo: '2. What data we collect',
        bloques: [
          {
            cabecera: ['When', 'Data'],
            tabla: [
              ['When you create an account', 'Email address, name, password (stored encrypted, never in readable text), language and, if you provide it, phone number.'],
              ['When you use the app or the site', 'A device identifier, the platform (Android, iOS or web), the app version and, if you accept notifications, the notification token.'],
              ['When you browse businesses', 'Which listings you view and whether you tap “call”, “WhatsApp”, “directions”, save or share. They are counted so each business can see how much interest it gets; they are not published with your name.'],
              ['When you search', 'The search text, the filters and an approximate area of about 5 km (never your exact location). It is anonymous and kept for 12 months.'],
              ['When you post', 'Reviews, ratings, comments, photos and lists. They appear with your profile name if they are public.'],
              ['If you allow location in the app', 'Your position, only to show you nearby places.'],
              ['If you own a business', 'Contact details of the person who manages the listing and what you write in it.'],
            ],
          },
          { p: 'We do not ask for sensitive personal data (health, religion, ethnic origin, sexual orientation, etc.) or banking data inside the app or the site.' },
        ],
      },
      {
        id: 'finalidades',
        titulo: '3. What we use your data for',
        bloques: [
          { h3: 'Necessary purposes' },
          {
            ul: [
              'Create and maintain your account, and verify your email.',
              'Save your favorites, lists and reviews.',
              'Moderate published content and handle reports.',
              'Send you service emails (verification, password recovery, account notices).',
              'Keep the service secure and prevent abuse.',
            ],
          },
          { h3: 'Purposes that need your consent' },
          {
            ul: [
              '**Analytics:** measure how Travel Oaxaca is used so we can improve it.',
              '**News:** send you recommendations, events or promotions.',
            ],
          },
          { p: 'You can accept or decline each one, and change your mind at any time. If you decline, the service works the same.' },
        ],
      },
      {
        id: 'terceros',
        titulo: '4. Who we share your data with',
        bloques: [
          { p: 'We do not sell your data. We share it only in these cases:' },
          {
            ul: [
              '**Businesses:** if you write to them through the contact form, they receive what you send (name, phone or email, and message).',
              '**Service providers** (system hosting, email delivery and photo storage). They process the data only to provide that service to us.',
              '**Authorities,** when a law or a duly grounded order requires it.',
            ],
          },
        ],
      },
      {
        id: 'derechos',
        titulo: '5. Your rights (ARCO)',
        bloques: [
          { p: `You have the right to **access** your data, **rectify** it, **cancel** it and **object** to its use. You can exercise them free of charge from your account, in the privacy section, or by writing to ${C}. We will answer within the deadlines set by law.` },
          { p: 'You can also withdraw your consent or limit the use of your data through the same channel.' },
          { p: 'If you believe your right was not honored, you may go to the Secretaría Anticorrupción y Buen Gobierno, the authority for personal data protection held by private parties in Mexico.' },
        ],
      },
      {
        id: 'eliminar',
        titulo: '6. How to delete your account',
        bloques: [
          { p: 'You can ask us to delete your account. When we do, we erase your email, name and phone number, and your account can no longer sign in. Reviews and comments you posted are kept without your name, so business ratings are not altered.' },
        ],
      },
      {
        id: 'conservacion',
        titulo: '7. How long we keep your data',
        bloques: [
          {
            ul: [
              'Searches: 12 months.',
              'Account and content: for as long as you have an account.',
              'Business usage statistics: kept as totals and archived over time.',
            ],
          },
        ],
      },
      {
        id: 'menores',
        titulo: '8. Minors',
        bloques: [
          { p: 'Travel Oaxaca is not directed at people under 18. If you believe a minor created an account without a parent’s or guardian’s permission, tell us and we will delete it.' },
        ],
      },
      {
        id: 'navegador',
        titulo: '9. Storage in your browser',
        bloques: [
          { p: 'We use browser or app storage to remember your session, your language and your preferences. We do not use third-party advertising cookies or external analytics tools.' },
        ],
      },
      {
        id: 'cambios',
        titulo: '10. Changes to this notice',
        bloques: [
          { p: 'If we change this notice we will tell you on the site and in the app, with the update date. If what we use your data for changes, we will ask for your consent again.' },
        ],
      },
    ],
  },
  terminos: {
    titulo: 'Terms of use',
    descripcion: 'The rules for using Travel Oaxaca: accounts, reviews, businesses and responsibilities.',
    secciones: [
      {
        id: 'que-es',
        titulo: '1. What Travel Oaxaca is',
        bloques: [
          { p: 'Travel Oaxaca is a digital guide to Oaxaca: places, events, routes and local businesses. We show information; **we do not sell services, make reservations or charge on behalf of businesses.** When you contact a business, the dealing is directly between you and it.' },
        ],
      },
      {
        id: 'aceptacion',
        titulo: '2. Acceptance',
        bloques: [{ p: 'By using the site or the app, or by creating an account, you accept these terms and the privacy notice. If you do not agree, do not use the service.' }],
      },
      {
        id: 'cuenta',
        titulo: '3. Your account',
        bloques: [
          {
            ul: [
              'You must be 18 or older and give true information.',
              'You are responsible for your password and for what is done with your account.',
              'We may suspend accounts that break these terms.',
            ],
          },
        ],
      },
      {
        id: 'resenas',
        titulo: '4. Reviews, photos and comments',
        bloques: [
          {
            ul: [
              'Write only about real experiences, and with respect.',
              'You may not insult, discriminate, threaten, post other people’s data, advertise, or upload photos that are not yours or that show other people without their permission.',
              'Photos and reviews go through moderation and may take time to appear or may not be published.',
              'You remain the owner of what you post, and you give us a free, non-exclusive permission to show it on Travel Oaxaca and on the Oaxaca Explora channels.',
              'You can edit or delete your reviews at any time.',
            ],
          },
        ],
      },
      {
        id: 'informacion',
        titulo: '5. Business information',
        bloques: [
          { p: 'Hours, prices, services and photos are entered by the businesses themselves or by our team and may change. Always confirm with the business before your visit. We are not responsible for changes or errors in that information, but you can report it from each listing.' },
          { p: 'Results marked **“Sponsored”** are spaces paid for by the business.' },
        ],
      },
      {
        id: 'negocios',
        titulo: '6. If you own a business',
        bloques: [
          {
            ul: [
              'You must be the owner or have authorization to manage the listing, and keep the information true.',
              'Plans, prices and benefits are on the “For businesses” page and may change with prior notice.',
              'Launch promotions or free periods may end; we will announce the end date.',
              'We may remove listings with false or misleading information or that break these terms.',
            ],
          },
        ],
      },
      {
        id: 'uso',
        titulo: '7. Permitted use',
        bloques: [{ p: 'You may not copy content in bulk, try to access areas that are not yours, send spam, or use the service for unlawful purposes.' }],
      },
      {
        id: 'propiedad',
        titulo: '8. Intellectual property',
        bloques: [{ p: `The Travel Oaxaca name, logo, design and software belong to ${R}. Oaxaca Explora editorial content belongs to its authors. You may not use them without written permission.` }],
      },
      {
        id: 'responsabilidad',
        titulo: '9. Limits of liability',
        bloques: [{ p: 'We offer the service “as is”. We will do our best to keep it available and correct, but we do not guarantee it is free of errors or interruptions, nor are we responsible for what happens during your visits or purchases with businesses, or for damages we cannot control. This does not limit rights the law gives you as a consumer.' }],
      },
      {
        id: 'cambios',
        titulo: '10. Changes and termination',
        bloques: [{ p: 'We may update these terms and will tell you on the site and in the app. You can stop using Travel Oaxaca and delete your account at any time.' }],
      },
      {
        id: 'ley',
        titulo: '11. Governing law and contact',
        bloques: [{ p: `These terms are governed by the laws of Mexico. For any dispute, the parties submit to the courts of Oaxaca, Oaxaca. Contact: ${C}.` }],
      },
    ],
  },
};

export const LEGAL: Record<Idioma, Record<ClaveLegal, DocumentoLegal>> = { es, en };

/** Parte un texto con **negritas** en trozos, para pintarlo sin innerHTML. */
export function partesTexto(texto: string): { t: string; b: boolean }[] {
  return texto
    .split('**')
    .map((t, i) => ({ t, b: i % 2 === 1 }))
    .filter((x) => x.t !== '');
}
