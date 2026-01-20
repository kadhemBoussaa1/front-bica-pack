import { Marque } from "./marque";


export class Client {

    id : number ; 
    name ?: string ; 
    matFiscale ?: string ; 
    createdBy ?: string ; 
    dateCreation ?: Date ; 
    marques ?:Marque[] ; 


}