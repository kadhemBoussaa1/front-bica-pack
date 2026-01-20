import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BonDeReceptionInkComponent } from './bon-de-reception-ink.component';
import { BonDeReceptionInkDetailsComponent } from './bon-de-reception-ink-details/bon-de-reception-ink-details.component';

const routes: Routes = [
  {
    path: '',
    component: BonDeReceptionInkComponent
  },
  {
    path: ':id',
    component: BonDeReceptionInkDetailsComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BonDeReceptionInkRoutingModule { }
