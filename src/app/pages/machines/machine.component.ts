import { Component, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MachineService } from 'src/app/services/machine.service';
import { Machine } from 'src/app/models/Machine.model';
import { MachineType } from 'src/app/models/machine-type.enum';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Table } from 'primeng/table';

@Component({
  selector: 'app-machine',
  templateUrl: './machine.component.html',
  styleUrls: ['./machine.component.scss', '../style-tab.scss'],
  providers: [ConfirmationService, MessageService]
})
export class MachineComponent implements OnInit {
  @ViewChild('dt') table!: Table;

  machines: Machine[] = [];
  machineDialog = false;
  machineForm!: FormGroup;
  selectedFile?: File;
  imagePreview?: string;

  machineTypeOptions = [
    { label: 'Sac Poignée Torsadée', value: MachineType.SAC_POIGNE_TORSADE },
    { label: 'Sac Poignée Plate', value: MachineType.SAC_POIGNE_PLATE },
    { label: 'Sac V', value: MachineType.SAC_V },
    { label: 'Impression', value: MachineType.IMPRESSION },
    { label: 'Cordon', value: MachineType.CORDON },
    { label: 'Coupe', value: MachineType.COUPE }
  ];

  maxDate = new Date();

  constructor(
    private fb: FormBuilder,
    private machineService: MachineService,
    private confirmationService: ConfirmationService,
    private messageService: MessageService
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.loadMachines();
  }

  initForm(): void {
    this.machineForm = this.fb.group({
      id: [null],
      name: ['', Validators.required],
      code: ['', Validators.required],
      price: [0],
      imageUrl: [null],
      machineType: [null, Validators.required],
      purchaseDate: [null],
      laizeMin: [null],
      laizeMax: [null],
      laize: [null],
      grammage: [null],
      grammageMinWithoutHandle: [null],
      grammageMaxWithoutHandle: [null],
      grammageMinWithHandle: [null],
      grammageMaxWithHandle: [null]
    });

    // Watch machineType changes to update validators
    this.machineForm.get('machineType')?.valueChanges.subscribe(() => {
      this.updateValidators();
    });
  }

  loadMachines(): void {
    this.machineService.getAll().subscribe(data => {
      this.machines = data;
    });
  }

  openNew(): void {
    this.machineForm.reset({
      name: '',
      code: '',
      price: 0,
      imageUrl: null,
      machineType: null,
      purchaseDate: null,
      laizeMin: null,
      laizeMax: null,
      laize: null,
      grammage: null,
      grammageMinWithoutHandle: null,
      grammageMaxWithoutHandle: null,
      grammageMinWithHandle: null,
      grammageMaxWithHandle: null
    });
    this.selectedFile = undefined;
    this.imagePreview = undefined;
    this.machineDialog = true;
  }

  editMachine(machine: Machine): void {
    const purchaseDate = machine.purchaseDate ? new Date(machine.purchaseDate) : null;
    this.machineForm.patchValue({
      ...machine,
      purchaseDate: purchaseDate
    });
    this.selectedFile = undefined;
    this.imagePreview = machine.imageUrl;
    this.machineDialog = true;
    this.updateValidators();
  }

  updateValidators(): void {
    const machineType = this.machineForm.get('machineType')?.value;
    
    // Reset all validators first
    const fields = ['laizeMin', 'laizeMax', 'laize', 'grammage', 
                    'grammageMinWithoutHandle', 'grammageMaxWithoutHandle',
                    'grammageMinWithHandle', 'grammageMaxWithHandle'];
    fields.forEach(field => {
      const control = this.machineForm.get(field);
      control?.clearValidators();
      control?.updateValueAndValidity({ emitEvent: false });
    });

    if (!machineType) return;

    // Apply validators based on machine type
    switch (machineType) {
      case MachineType.SAC_POIGNE_TORSADE:
      case MachineType.SAC_POIGNE_PLATE:
        this.machineForm.get('laizeMin')?.setValidators([Validators.required]);
        this.machineForm.get('laizeMax')?.setValidators([Validators.required]);
        this.machineForm.get('grammageMinWithoutHandle')?.setValidators([Validators.required]);
        this.machineForm.get('grammageMaxWithoutHandle')?.setValidators([Validators.required]);
        this.machineForm.get('grammageMinWithHandle')?.setValidators([Validators.required]);
        this.machineForm.get('grammageMaxWithHandle')?.setValidators([Validators.required]);
        break;

      case MachineType.SAC_V:
        this.machineForm.get('laize')?.setValidators([Validators.required]);
        this.machineForm.get('grammage')?.setValidators([Validators.required]);
        break;

      case MachineType.IMPRESSION:
        this.machineForm.get('laize')?.setValidators([Validators.required]);
        break;

      case MachineType.CORDON:
        this.machineForm.get('laize')?.setValidators([Validators.required, Validators.min(20), Validators.max(100)]);
        this.machineForm.get('grammage')?.setValidators([Validators.required, Validators.min(20), Validators.max(60)]);
        break;

      case MachineType.COUPE:
        this.machineForm.get('laizeMax')?.setValidators([Validators.max(180)]);
        break;
    }

    // Update validity for all fields
    fields.forEach(field => {
      this.machineForm.get(field)?.updateValueAndValidity({ emitEvent: false });
    });
  }

  shouldShowField(fieldName: string): boolean {
    const machineType = this.machineForm.get('machineType')?.value;
    if (!machineType) return false;

    switch (fieldName) {
      case 'laizeMin':
      case 'laizeMax':
      case 'grammageMinWithoutHandle':
      case 'grammageMaxWithoutHandle':
      case 'grammageMinWithHandle':
      case 'grammageMaxWithHandle':
        return machineType === MachineType.SAC_POIGNE_TORSADE || 
               machineType === MachineType.SAC_POIGNE_PLATE;

      case 'laize':
        return machineType === MachineType.SAC_V || 
               machineType === MachineType.IMPRESSION || 
               machineType === MachineType.CORDON;

      case 'grammage':
        return machineType === MachineType.SAC_V || 
               machineType === MachineType.CORDON;

      case 'laizeMax':
        if (machineType === MachineType.COUPE) return true;
        return machineType === MachineType.SAC_POIGNE_TORSADE || 
               machineType === MachineType.SAC_POIGNE_PLATE;

      default:
        return false;
    }
  }

  validateMachineFields(): boolean {
    const machineType = this.machineForm.get('machineType')?.value;
    if (!machineType) {
      this.showError('Le type de machine est requis');
      return false;
    }

    const formValue = this.machineForm.value;

    switch (machineType) {
      case MachineType.SAC_POIGNE_TORSADE:
      case MachineType.SAC_POIGNE_PLATE:
        if (!formValue.laizeMin || !formValue.laizeMax || 
            !formValue.grammageMinWithoutHandle || !formValue.grammageMaxWithoutHandle ||
            !formValue.grammageMinWithHandle || !formValue.grammageMaxWithHandle) {
          this.showError('Tous les champs sont requis pour ce type de machine');
          return false;
        }
        break;

      case MachineType.SAC_V:
        if (!formValue.laize || !formValue.grammage) {
          this.showError('Laize et grammage sont requis pour ce type de machine');
          return false;
        }
        break;

      case MachineType.IMPRESSION:
        if (!formValue.laize) {
          this.showError('Laize est requis pour ce type de machine');
          return false;
        }
        break;

      case MachineType.CORDON:
        if (!formValue.laize || !formValue.grammage) {
          this.showError('Laize et grammage sont requis pour ce type de machine');
          return false;
        }
        if (formValue.laize < 20 || formValue.laize > 100) {
          this.showError('Laize pour CORDON doit être entre 20 et 100');
          return false;
        }
        if (formValue.grammage < 20 || formValue.grammage > 60) {
          this.showError('Grammage pour CORDON doit être entre 20 et 60 g/m²');
          return false;
        }
        break;

      case MachineType.COUPE:
        if (formValue.laizeMax && formValue.laizeMax > 180) {
          this.showError('LaizeMax pour COUPE ne doit pas dépasser 180 cm');
          return false;
        }
        break;
    }

    return true;
  }

  saveMachine(): void {
    if (this.machineForm.invalid) {
      this.machineForm.markAllAsTouched();
      this.showError('Veuillez remplir tous les champs requis');
      return;
    }

    if (!this.validateMachineFields()) {
      return;
    }

    const formValue = this.machineForm.value;
    const machine: Machine = {
      id: formValue.id,
      name: formValue.name,
      code: formValue.code,
      price: formValue.price || 0,
      imageUrl: formValue.imageUrl,
      machineType: formValue.machineType,
      purchaseDate: formValue.purchaseDate ? this.formatDate(formValue.purchaseDate) : undefined,
      laizeMin: formValue.laizeMin,
      laizeMax: formValue.laizeMax,
      laize: formValue.laize,
      grammage: formValue.grammage,
      grammageMinWithoutHandle: formValue.grammageMinWithoutHandle,
      grammageMaxWithoutHandle: formValue.grammageMaxWithoutHandle,
      grammageMinWithHandle: formValue.grammageMinWithHandle,
      grammageMaxWithHandle: formValue.grammageMaxWithHandle
    };

    if (machine.id) {
      this.machineService.update(machine.id, machine).subscribe({
        next: (updatedMachine) => {
          if (this.selectedFile) {
            this.uploadMachineImage(updatedMachine.id!, this.selectedFile);
          } else {
            this.loadMachines();
            this.showSuccess('Machine mise à jour');
          }
          this.machineDialog = false;
        },
        error: (error) => {
          this.handleError(error);
        }
      });
    } else {
      this.machineService.create(machine).subscribe({
        next: (createdMachine) => {
          if (this.selectedFile && createdMachine.id) {
            this.uploadMachineImage(createdMachine.id, this.selectedFile);
          } else {
            this.loadMachines();
            this.showSuccess('Machine créée');
          }
          this.machineDialog = false;
        },
        error: (error) => {
          this.handleError(error);
        }
      });
    }
  }

  formatDate(date: Date): string {
    if (!date) return '';
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  handleError(error: any): void {
    if (error.status === 400) {
      const errorMessage = error.error?.message || error.error || 'Erreur de validation';
      this.showError(errorMessage);
    } else {
      this.showError('Une erreur est survenue');
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    // Validate file type (images only)
    if (!file.type.startsWith('image/')) {
      this.showError('Please select an image file');
      input.value = '';
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      this.showError('File size must be less than 10MB');
      input.value = '';
      return;
    }

    this.selectedFile = file;

    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  uploadMachineImage(machineId: number, file: File): void {
    this.machineService.uploadImage(machineId, file).subscribe({
      next: () => {
        this.loadMachines();
        this.showSuccess('Machine image uploaded successfully');
        this.selectedFile = undefined;
      },
      error: () => {
        this.showError('Failed to upload image');
      }
    });
  }

  deleteMachine(machine: Machine): void {
    this.confirmationService.confirm({
      message: `Delete machine "${machine.name}" ?`,
      accept: () => {
        this.machineService.delete(machine.id!).subscribe(() => {
          this.loadMachines();
          this.showSuccess('Machine deleted');
        });
      }
    });
  }

  private showSuccess(message: string): void {
    this.messageService.add({
      severity: 'success',
      summary: 'Success',
      detail: message
    });
  }

  private showError(message: string): void {
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message
    });
  }

  onGlobalFilter(table: Table, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    table.filterGlobal(value, 'contains');
  }

  getFieldError(fieldName: string): string {
    const control = this.machineForm.get(fieldName);
    if (control && control.invalid && (control.dirty || control.touched)) {
      if (control.errors?.['required']) {
        return 'Ce champ est requis';
      }
      if (control.errors?.['min']) {
        return `La valeur minimale est ${control.errors['min'].min}`;
      }
      if (control.errors?.['max']) {
        return `La valeur maximale est ${control.errors['max'].max}`;
      }
    }
    return '';
  }

  getMachineTypeLabel(type: MachineType): string {
    const option = this.machineTypeOptions.find(opt => opt.value === type);
    return option ? option.label : type;
  }
}
