export interface Cliente { id:number; nombre:string; telefono?:string }
export interface Mesa { id:number; numero:string; capacidad:number; ubicacion?:string }
export interface Reserva { id:number; inicio:string; fin:string; personas:number; mesa:Mesa; cliente:Cliente }
