import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { LocalePipe } from '../../../shared/pipes/locale-pipe';
import { UserService } from '../../../core/services/user-service';
import { User } from '../../../core/models/User/user.model';
import { ActionButton } from '../../../shared/components/action-button/action-button';
import { FormError } from '../../../shared/components/form-error/form-error';
import { EmailValidator } from '../../../shared/validators/email.validator';
import { Alert } from '../../../shared/components/alert/alert';
import { SectionHeader } from '../../../shared/components/section-header/section-header';
import { formatMonthYear } from '../../../shared/helpers/date.helper';
import { BaseComponent } from '../../../shared/base/base-component';

@Component({
  selector: 'app-personal-information',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LocalePipe,
    ActionButton,
    FormError,
    Alert,
    SectionHeader,
  ],
  templateUrl: './personal-information.html',
  styleUrl: './personal-information.scss',
})
export class PersonalInformation extends BaseComponent implements OnInit {
  private fb = inject(FormBuilder);
  private userService = inject(UserService);

  user = signal<User | null>(null);
  isLoadingUser = signal<boolean>(false);
  isSaving = signal<boolean>(false);
  successMessage = signal<string | null>(null);

  infoForm: FormGroup = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(4)]],
    email: ['', [Validators.required, EmailValidator()]],
  });

  get registrationFormatted(): string {
    return formatMonthYear(this.user()?.createdAt);
  }

  get isFormChanged(): boolean {
    const currentUser = this.user();
    if (!currentUser) return false;
    const currentUsername = this.infoForm.get('username')?.value?.trim();
    const currentEmail = this.infoForm.get('email')?.value?.trim();
    return currentUsername !== currentUser.username || currentEmail !== currentUser.email;
  }

  ngOnInit(): void {
    this.loadUserProfile();
  }

  loadUserProfile(): void {
    this.isLoadingUser.set(true);
    this.serverError.set(null);

    this.userService.getUserProfile().subscribe({
      next: (userData: User) => {
        this.user.set(userData);
        this.isLoadingUser.set(false);

        this.infoForm.patchValue({
          username: userData.username || '',
          email: userData.email || '',
        });
      },
      error: (err) => {
        this.isLoadingUser.set(false);
        console.error('Failed to load user profile', err);
        this.serverError.set(this.getServerErrorMessage(err));
      },
    });
  }

  onSave(): void {
    const profileChanges = this.getValidatedProfileChanges();
    if (!profileChanges) {
      return;
    }

    this.isSaving.set(true);
    this.successMessage.set(null);
    this.serverError.set(null);

    this.userService.updateProfile(profileChanges).subscribe({
      next: (updatedUser: User) => {
        this.isSaving.set(false);
        this.successMessage.set('ProfileUpdatedSuccessfully');
        this.user.set({ ...this.user()!, ...updatedUser, ...profileChanges });
      },
      error: (err) => {
        this.isSaving.set(false);
        console.error('Failed to update personal info', err);
        this.serverError.set(this.getServerErrorMessage(err));
      },
    });
  }

  private getValidatedProfileChanges(): { username: string; email: string } | null {
    this.infoForm.markAllAsTouched();
    if (this.infoForm.invalid) {
      return null;
    }

    const currentUser = this.user();
    const newUsername = this.infoForm.get('username')?.value?.trim();
    const newEmail = this.infoForm.get('email')?.value?.trim();
    const usernameChanged = currentUser && newUsername !== currentUser.username;
    const emailChanged = currentUser && newEmail !== currentUser.email;

    if (!usernameChanged && !emailChanged) {
      return null;
    }

    return { username: newUsername, email: newEmail };
  }
}
