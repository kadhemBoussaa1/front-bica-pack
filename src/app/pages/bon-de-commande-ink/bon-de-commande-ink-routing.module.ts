import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeCommandeInkComponent } from './bon-de-commande-ink.component';
import { BonDeCommandeInkDetailsComponent } from './bon-de-commande-ink-details/bon-de-commande-ink-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeCommandeInkComponent
  },
  {
    path: ':id',
    component: BonDeCommandeInkDetailsComponent 
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeCommandeInkRoutingModule { }
