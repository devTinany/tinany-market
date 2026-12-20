export interface Usuario{
    id:number
    email:string
    tipo:string
}

export interface AuthResponse{
    usuario:Usuario
    token:string
}