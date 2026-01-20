import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { OffresDePrixComponent } from './offres-de-prix.component';

const routes: Routes = [
  {
    path : '' , component : OffresDePrixComponent
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class OffresDePrixRoutingModule { }
