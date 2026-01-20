import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeCommandeComponent } from './bon-de-commande.component';
import { BonDeCommandeDetailsComponent } from './bon-de-commande-details/bon-de-commande-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeCommandeComponent
  },
  {
    path: ':id',
    component: BonDeCommandeDetailsComponent 
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeCommandeRoutingModule { }