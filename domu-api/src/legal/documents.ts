import { createHash } from 'node:crypto';
import content from './documentos.json';

export const documentIds = ['privacy', 'terms'] as const;
export type DocumentId = (typeof documentIds)[number];

function versioned<T extends (typeof content)[DocumentId]>(doc: T) {
  const { responsable } = content;
  const contact = `${responsable.nombre}. Domicilio: ${responsable.domicilio}. Correo de contacto: ${responsable.correo}.`;
  const published = Object.values(responsable).every(
    (value) => value.trim() && !value.includes('['),
  );
  const version = createHash('sha256')
    .update(JSON.stringify({ doc, responsable }))
    .digest('hex');
  return { ...doc, contact, published, version };
}

export const documents = {
  privacy: versioned(content.privacy),
  terms: versioned(content.terms),
};
