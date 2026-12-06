/** A document the person picked: the file itself (uri) is uploaded on submit, not just its name. */
export interface PickedDocument { uri: string; name: string; mimeType?: string }
