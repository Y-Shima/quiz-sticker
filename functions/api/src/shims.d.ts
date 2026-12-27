declare module '*.txt' {
  const content: string
  export default content
}
declare module '*.png' {
  const content: Uint8Array
  export default content
}
declare module '*.ttf' {
  const content: Uint8Array
  export default content
}
