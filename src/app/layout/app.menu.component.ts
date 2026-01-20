import { OnInit, OnDestroy } from '@angular/core';
import { Component } from '@angular/core';
import { LayoutService } from './service/app.layout.service';
import { TranslationService } from '../services/translation.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-menu',
    templateUrl: './app.menu.component.html',
    styleUrls: ['./app.menu.component.scss'],
})
export class AppMenuComponent implements OnInit, OnDestroy {

    model: any[] = [];
    private langChangeSubscription!: Subscription;

    constructor(
        public layoutService: LayoutService,
        private translationService: TranslationService
    ) { }

    ngOnInit() {
        this.updateMenu();

        this.langChangeSubscription = this.translationService.currentLang$.subscribe(() => {
            this.updateMenu();
            console.log('🔄 Menu mis à jour');
        });
    }

    ngOnDestroy() {
        if (this.langChangeSubscription) {
            this.langChangeSubscription.unsubscribe();
        }
    }

    private updateMenu(): void {
        this.model = [
            {
                label: this.translationService.instant('MENU.PRODUCTION'),
                items: [
                    { 
                        label: this.translationService.instant('MENU.COMMANDS'), 
                        icon: 'pi pi-shopping-bag', 
                        routerLink: ['/pages/commandes'] 
                    }, 
                    {
                        label: this.translationService.instant('MENU.SUPPLIERS'),
                        icon: 'pi pi-sitemap',
                        routerLink: ['/pages/fournisseurs']
                    },
                ]
            },
            {
                label: this.translationService.instant('MENU.FACTURATION_EXPORT'),
                items: [
                    {
                        label: this.translationService.instant('MENU.PRICE_OFFER'),
                        icon: 'pi pi-receipt',
                        routerLink: ['/pages/offres-de-prix'],
                    },
                    {
                        label: this.translationService.instant('MENU.BILLING'),
                        icon: 'pi pi-receipt',
                        routerLink: ['/pages/facturation-commandes'],
                    },
                    {
                        label: this.translationService.instant('MENU.EXPORTS'),
                        icon: 'pi pi-truck',
                        routerLink: ['/pages/exportation-commandes'],
                    },
                    {
                        label: this.translationService.instant('MENU.SALES'),
                        icon: 'pi pi-fw pi-receipt',
                        routerLink: ['/pages/factures-vente'],
                    },  
                ],
            },
            {
                label: this.translationService.instant('MENU.STOCK'),
                items: [
                    {
                        label: this.translationService.instant('MENU.PURCHASES'),
                        icon: 'pi pi-receipt',
                        routerLink: ['/pages/factures-achat'],
                    },
                    {
                        label: this.translationService.instant('MENU.IMPORTS'),
                        icon: 'pi pi-cloud-download',
                        routerLink: ['/pages/import']
                    },

                    {
                        label: this.translationService.instant('MENU.PURCHASE_ORDER'),
                        icon: 'pi pi-clipboard',
                        // routerLink: ['/pages/bon-de-commande']
                          items: [
                            {
                                label: 'Bon de commande - Papier',
                                icon: 'pi pi-clipboard',
                                routerLink: ['/pages/bon-de-commande']
                            },
                            {
                                label: 'Bon de commande - Colle',
                                icon: 'pi pi-clipboard',
                                routerLink: ['/pages/bon-de-commande-glue']
                            },
                            {
                                label: 'Bon de commande - Encre',
                                icon: 'pi pi-clipboard',
                                routerLink: ['/pages/bon-de-commande-ink']
                            }
                        ]
                    },
                    {
                        label: this.translationService.instant('MENU.RECEIPT_NOTE'),
                        icon: 'pi pi-clipboard',
                        // routerLink: ['/pages/bon-de-reception']
                          items: [
                            {
                                label: 'Bon de réception - Papier',
                                icon: 'pi pi-inbox',
                                routerLink: ['/pages/bon-de-reception']
                            },
                            {
                                label: 'Bon de réception - Colle',
                                icon: 'pi pi-inbox',
                                routerLink: ['/pages/bon-de-reception-glue']
                            },
                            {
                                label: 'Bon de réception - Encre',
                                icon: 'pi pi-inbox',
                                routerLink: ['/pages/bon-de-reception-ink']
                            }
                        ]
                    },
                ]
                
            },
            {
                label: this.translationService.instant('MENU.HRM'),
                items: [
                    {
                        label: this.translationService.instant('MENU.EMPLOYEES'),
                        icon: 'pi pi-users',
                        routerLink: ['/pages/employees'],
                    },
                    {
                        label: this.translationService.instant('MENU.ATTENDANCE'),
                        icon: 'pi pi-address-book',
                        routerLink: ['/pages/attendance-presence/1'],
                    },
                ],
            },
            {
                label: this.translationService.instant('MENU.ACCOUNTING'),
                items: [ {
                                label: 'Machines',
                                icon: 'pi  pi-address-book',
                                routerLink: ['/pages/machines'],
                            },],
            },
        ];
    }
}