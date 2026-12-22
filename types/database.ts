// ============================================================================
// FICHIER GÉNÉRÉ — NE PAS MODIFIER À LA MAIN (AGENTS.md §3)
// Source : migrations supabase/migrations/* · Commande : pnpm db:types
// Seul le schéma public (exposé à l'API) est typé ; private et audit ne le sont pas.
// ============================================================================

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_settings": {
                  Row: {
                    "cents_per_1k_chars": number,"enabled": boolean,"id": boolean,"monthly_cap_cents": number,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cents_per_1k_chars"?: number,"enabled"?: boolean,"id"?: boolean,"monthly_cap_cents"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "cents_per_1k_chars"?: number,"enabled"?: boolean,"id"?: boolean,"monthly_cap_cents"?: number,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"appointments": {
                  Row: {
                    "clio_calendar_entry_id": string | null,"created_at": string,"description": string | null,"ends_at": string | null,"id": string,"last_synced_at": string | null,"location": string | null,"matter_id": string,"meeting_url": string | null,"starts_at": string,"status": Database["public"]['Enums']["appointment_status"],"timezone": string,"title": string,"updated_at": string,"with_staff_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "clio_calendar_entry_id"?: string | null,"created_at"?: string,"description"?: string | null,"ends_at"?: string | null,"id"?: string,"last_synced_at"?: string | null,"location"?: string | null,"matter_id": string,"meeting_url"?: string | null,"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"],"timezone"?: string,"title": string,"updated_at"?: string,"with_staff_name"?: string | null
                  }
                  Update: {
                    "clio_calendar_entry_id"?: string | null,"created_at"?: string,"description"?: string | null,"ends_at"?: string | null,"id"?: string,"last_synced_at"?: string | null,"location"?: string | null,"matter_id"?: string,"meeting_url"?: string | null,"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"],"timezone"?: string,"title"?: string,"updated_at"?: string,"with_staff_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    }
                  ]
                },"client_invitation_matters": {
                  Row: {
                    "access_level": Database["public"]['Enums']["access_level"],"invitation_id": string,"matter_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_level"?: Database["public"]['Enums']["access_level"],"invitation_id": string,"matter_id": string
                  }
                  Update: {
                    "access_level"?: Database["public"]['Enums']["access_level"],"invitation_id"?: string,"matter_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_invitation_matters_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "client_invitations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_invitation_matters_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    }
                  ]
                },"client_invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_user_id": string | null,"clio_contact_id": string | null,"created_at": string,"email": string,"expires_at": string,"first_name": string | null,"id": string,"invited_by": string | null,"last_name": string | null,"organization_id": string | null,"preferred_language": string,"revoked_at": string | null,"status": Database["public"]['Enums']["invitation_status"],"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_user_id"?: string | null,"clio_contact_id"?: string | null,"created_at"?: string,"email": string,"expires_at"?: string,"first_name"?: string | null,"id"?: string,"invited_by"?: string | null,"last_name"?: string | null,"organization_id"?: string | null,"preferred_language"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"token_hash": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_user_id"?: string | null,"clio_contact_id"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"first_name"?: string | null,"id"?: string,"invited_by"?: string | null,"last_name"?: string | null,"organization_id"?: string | null,"preferred_language"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["invitation_status"],"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_invitations_accepted_user_id_fkey"
      columns: ["accepted_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_invitations_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_invitations_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"client_uploads": {
                  Row: {
                    "attempts": number,"clio_document_id": string | null,"clio_file_name": string | null,"confirmation_number": string,"created_at": string,"declared_type": string,"deposited_at": string | null,"file_name": string,"id": string,"last_error": string | null,"matter_id": string,"next_attempt_at": string,"request_id": string | null,"scan_status": string,"sha256": string | null,"size_bytes": number,"status": string,"updated_at": string,"uploaded_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"clio_document_id"?: string | null,"clio_file_name"?: string | null,"confirmation_number"?: string,"created_at"?: string,"declared_type": string,"deposited_at"?: string | null,"file_name": string,"id"?: string,"last_error"?: string | null,"matter_id": string,"next_attempt_at"?: string,"request_id"?: string | null,"scan_status"?: string,"sha256"?: string | null,"size_bytes": number,"status"?: string,"updated_at"?: string,"uploaded_by": string
                  }
                  Update: {
                    "attempts"?: number,"clio_document_id"?: string | null,"clio_file_name"?: string | null,"confirmation_number"?: string,"created_at"?: string,"declared_type"?: string,"deposited_at"?: string | null,"file_name"?: string,"id"?: string,"last_error"?: string | null,"matter_id"?: string,"next_attempt_at"?: string,"request_id"?: string | null,"scan_status"?: string,"sha256"?: string | null,"size_bytes"?: number,"status"?: string,"updated_at"?: string,"uploaded_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_uploads_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_uploads_request_id_fkey"
      columns: ["request_id"]
isOneToOne: false
      referencedRelation: "document_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_uploads_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_clause_history": {
                  Row: {
                    "body": string,"changed_at": string,"changed_by": string | null,"clause_id": string,"id": number,"title": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"changed_at"?: string,"changed_by"?: string | null,"clause_id": string,"id"?: never,"title": string,"version": number
                  }
                  Update: {
                    "body"?: string,"changed_at"?: string,"changed_by"?: string | null,"clause_id"?: string,"id"?: never,"title"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_clause_history_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_clause_history_clause_id_fkey"
      columns: ["clause_id"]
isOneToOne: false
      referencedRelation: "contract_clauses"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_clauses": {
                  Row: {
                    "body": string,"created_at": string,"created_by": string | null,"domain": string,"id": string,"is_active": boolean,"language": string,"title": string,"updated_at": string,"updated_by": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"created_by"?: string | null,"domain"?: string,"id"?: string,"is_active"?: boolean,"language": string,"title": string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"created_by"?: string | null,"domain"?: string,"id"?: string,"is_active"?: boolean,"language"?: string,"title"?: string,"updated_at"?: string,"updated_by"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_clauses_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_clauses_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_comments": {
                  Row: {
                    "body": string,"contract_id": string,"created_at": string,"created_by": string | null,"id": string,"resolved_at": string | null,"resolved_by": string | null,"section_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"contract_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"section_id"?: string | null
                  }
                  Update: {
                    "body"?: string,"contract_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"resolved_at"?: string | null,"resolved_by"?: string | null,"section_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_comments_contract_id_fkey"
      columns: ["contract_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_comments_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_comments_resolved_by_fkey"
      columns: ["resolved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_comments_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "contract_sections"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_deposits": {
                  Row: {
                    "attempts": number,"contract_id": string,"created_at": string,"deposited_at": string | null,"external_id": string | null,"id": string,"last_error": string | null,"next_attempt_at": string,"status": string,"target": string,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"contract_id": string,"created_at"?: string,"deposited_at"?: string | null,"external_id"?: string | null,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"status"?: string,"target": string,"updated_at"?: string,"version": number
                  }
                  Update: {
                    "attempts"?: number,"contract_id"?: string,"created_at"?: string,"deposited_at"?: string | null,"external_id"?: string | null,"id"?: string,"last_error"?: string | null,"next_attempt_at"?: string,"status"?: string,"target"?: string,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_deposits_contract_id_fkey"
      columns: ["contract_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_line_items": {
                  Row: {
                    "contract_id": string,"created_at": string,"description": string,"id": string,"position": number,"pricing": string,"quantity": number,"service_id": string | null,"unit_price": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contract_id": string,"created_at"?: string,"description": string,"id"?: string,"position"?: number,"pricing"?: string,"quantity"?: number,"service_id"?: string | null,"unit_price": number,"updated_at"?: string
                  }
                  Update: {
                    "contract_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"position"?: number,"pricing"?: string,"quantity"?: number,"service_id"?: string | null,"unit_price"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_line_items_contract_id_fkey"
      columns: ["contract_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_line_items_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "service_catalog"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_sections": {
                  Row: {
                    "ai_assisted": boolean,"body": NonNullable<Json>,"contract_id": string,"created_at": string,"id": string,"position": number,"title": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_assisted"?: boolean,"body"?: NonNullable<Json>,"contract_id": string,"created_at"?: string,"id"?: string,"position": number,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "ai_assisted"?: boolean,"body"?: NonNullable<Json>,"contract_id"?: string,"created_at"?: string,"id"?: string,"position"?: number,"title"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_sections_contract_id_fkey"
      columns: ["contract_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_sections_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_template_versions": {
                  Row: {
                    "created_at": string,"created_by": string | null,"line_items": NonNullable<Json>,"sections": NonNullable<Json>,"template_id": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"line_items"?: NonNullable<Json>,"sections": NonNullable<Json>,"template_id": string,"version": number
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"line_items"?: NonNullable<Json>,"sections"?: NonNullable<Json>,"template_id"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_template_versions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_template_versions_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "contract_templates"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_templates": {
                  Row: {
                    "created_at": string,"created_by": string | null,"current_version": number,"description": string | null,"domain": string,"id": string,"is_mock": boolean,"language": string,"name": string,"needs_review": boolean,"signing": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"current_version"?: number,"description"?: string | null,"domain"?: string,"id"?: string,"is_mock"?: boolean,"language": string,"name": string,"needs_review"?: boolean,"signing"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"current_version"?: number,"description"?: string | null,"domain"?: string,"id"?: string,"is_mock"?: boolean,"language"?: string,"name"?: string,"needs_review"?: boolean,"signing"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_templates_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contract_versions": {
                  Row: {
                    "contract_id": string,"created_at": string,"created_by": string | null,"id": string,"label": string | null,"snapshot": NonNullable<Json>,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "contract_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"label"?: string | null,"snapshot": NonNullable<Json>,"version": number
                  }
                  Update: {
                    "contract_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"label"?: string | null,"snapshot"?: NonNullable<Json>,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "contract_versions_contract_id_fkey"
      columns: ["contract_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contract_versions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"contracts": {
                  Row: {
                    "accepted_at": string | null,"accepted_name": string | null,"cancel_reason": string | null,"client_address": string | null,"client_email": string | null,"client_id": string | null,"client_language": string,"client_name": string,"client_phone": string | null,"client_province": string | null,"created_at": string,"created_by": string,"decline_reason": string | null,"declined_at": string | null,"id": string,"is_mock": boolean,"language": string,"locked_by": string | null,"locked_until": string | null,"matter_id": string | null,"pdf_sha256": string | null,"previous_id": string | null,"reminded_at": string | null,"reminder_count": number,"sent_at": string | null,"sent_by": string | null,"sent_version": number | null,"signing_mode": string | null,"status": string,"superseded_by": string | null,"template_draft": boolean,"template_id": string | null,"template_version": number | null,"title": string,"updated_at": string,"validated_at": string | null,"validated_by": string | null,"validated_version": number | null,"viewed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_name"?: string | null,"cancel_reason"?: string | null,"client_address"?: string | null,"client_email"?: string | null,"client_id"?: string | null,"client_language"?: string,"client_name": string,"client_phone"?: string | null,"client_province"?: string | null,"created_at"?: string,"created_by"?: string,"decline_reason"?: string | null,"declined_at"?: string | null,"id"?: string,"is_mock"?: boolean,"language"?: string,"locked_by"?: string | null,"locked_until"?: string | null,"matter_id"?: string | null,"pdf_sha256"?: string | null,"previous_id"?: string | null,"reminded_at"?: string | null,"reminder_count"?: number,"sent_at"?: string | null,"sent_by"?: string | null,"sent_version"?: number | null,"signing_mode"?: string | null,"status"?: string,"superseded_by"?: string | null,"template_draft"?: boolean,"template_id"?: string | null,"template_version"?: number | null,"title": string,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null,"validated_version"?: number | null,"viewed_at"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_name"?: string | null,"cancel_reason"?: string | null,"client_address"?: string | null,"client_email"?: string | null,"client_id"?: string | null,"client_language"?: string,"client_name"?: string,"client_phone"?: string | null,"client_province"?: string | null,"created_at"?: string,"created_by"?: string,"decline_reason"?: string | null,"declined_at"?: string | null,"id"?: string,"is_mock"?: boolean,"language"?: string,"locked_by"?: string | null,"locked_until"?: string | null,"matter_id"?: string | null,"pdf_sha256"?: string | null,"previous_id"?: string | null,"reminded_at"?: string | null,"reminder_count"?: number,"sent_at"?: string | null,"sent_by"?: string | null,"sent_version"?: number | null,"signing_mode"?: string | null,"status"?: string,"superseded_by"?: string | null,"template_draft"?: boolean,"template_id"?: string | null,"template_version"?: number | null,"title"?: string,"updated_at"?: string,"validated_at"?: string | null,"validated_by"?: string | null,"validated_version"?: number | null,"viewed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "contracts_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_locked_by_fkey"
      columns: ["locked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_previous_id_fkey"
      columns: ["previous_id"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_sent_by_fkey"
      columns: ["sent_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_superseded_by_fkey"
      columns: ["superseded_by"]
isOneToOne: false
      referencedRelation: "contracts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_template_id_fkey"
      columns: ["template_id"]
isOneToOne: false
      referencedRelation: "contract_templates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contracts_validated_by_fkey"
      columns: ["validated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_participants": {
                  Row: {
                    "added_at": string,"conversation_id": string,"last_read_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"conversation_id": string,"last_read_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "added_at"?: string,"conversation_id"?: string,"last_read_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_participants_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_participants_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "closed_at": string | null,"created_at": string,"created_by": string | null,"id": string,"last_message_at": string | null,"matter_id": string | null,"scope": Database["public"]['Enums']["conversation_scope"],"subject": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"last_message_at"?: string | null,"matter_id"?: string | null,"scope"?: Database["public"]['Enums']["conversation_scope"],"subject"?: string | null
                  }
                  Update: {
                    "closed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"last_message_at"?: string | null,"matter_id"?: string | null,"scope"?: Database["public"]['Enums']["conversation_scope"],"subject"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    }
                  ]
                },"court_calendar_viewers": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_calendar_viewers_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_calendar_viewers_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_date_attendees": {
                  Row: {
                    "court_date_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "court_date_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "court_date_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_date_attendees_court_date_id_fkey"
      columns: ["court_date_id"]
isOneToOne: false
      referencedRelation: "court_dates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_date_attendees_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"court_dates": {
                  Row: {
                    "all_day": boolean,"cancel_reason": string | null,"client_instructions": string | null,"clio_calendar_entry_id": string | null,"clio_change": string | null,"clio_changed_at": string | null,"clio_sync_status": string,"clio_synced_at": string | null,"confirmed_at": string | null,"confirmed_by": string | null,"court_id": string | null,"created_at": string,"created_by": string | null,"docket_number": string | null,"ends_at": string | null,"id": string,"judge": string | null,"kind": string,"matter_id": string,"mode": string,"notes": string | null,"replaces_id": string | null,"room": string | null,"source": string,"starts_at": string,"status": string,"timezone": string,"updated_at": string,"virtual_link": string | null,"visible_to_client": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"cancel_reason"?: string | null,"client_instructions"?: string | null,"clio_calendar_entry_id"?: string | null,"clio_change"?: string | null,"clio_changed_at"?: string | null,"clio_sync_status"?: string,"clio_synced_at"?: string | null,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"court_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"docket_number"?: string | null,"ends_at"?: string | null,"id"?: string,"judge"?: string | null,"kind": string,"matter_id": string,"mode"?: string,"notes"?: string | null,"replaces_id"?: string | null,"room"?: string | null,"source"?: string,"starts_at": string,"status"?: string,"timezone": string,"updated_at"?: string,"virtual_link"?: string | null,"visible_to_client"?: boolean
                  }
                  Update: {
                    "all_day"?: boolean,"cancel_reason"?: string | null,"client_instructions"?: string | null,"clio_calendar_entry_id"?: string | null,"clio_change"?: string | null,"clio_changed_at"?: string | null,"clio_sync_status"?: string,"clio_synced_at"?: string | null,"confirmed_at"?: string | null,"confirmed_by"?: string | null,"court_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"docket_number"?: string | null,"ends_at"?: string | null,"id"?: string,"judge"?: string | null,"kind"?: string,"matter_id"?: string,"mode"?: string,"notes"?: string | null,"replaces_id"?: string | null,"room"?: string | null,"source"?: string,"starts_at"?: string,"status"?: string,"timezone"?: string,"updated_at"?: string,"virtual_link"?: string | null,"visible_to_client"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_dates_confirmed_by_fkey"
      columns: ["confirmed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_dates_court_id_fkey"
      columns: ["court_id"]
isOneToOne: false
      referencedRelation: "courts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_dates_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_dates_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_dates_replaces_id_fkey"
      columns: ["replaces_id"]
isOneToOne: false
      referencedRelation: "court_dates"
      referencedColumns: ["id"]
    }
                  ]
                },"courts": {
                  Row: {
                    "address": string | null,"created_at": string,"id": string,"is_active": boolean,"name_en": string,"name_fr": string,"position": number,"province": string,"timezone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en": string,"name_fr": string,"position"?: number,"province": string,"timezone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en"?: string,"name_fr"?: string,"position"?: number,"province"?: string,"timezone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"document_requests": {
                  Row: {
                    "created_at": string,"description": string | null,"description_en": string | null,"due_date": string | null,"fulfilled_at": string | null,"fulfilled_document_id": string | null,"id": string,"matter_id": string,"requested_by": string | null,"requested_from": string,"status": Database["public"]['Enums']["request_status"],"title": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"description_en"?: string | null,"due_date"?: string | null,"fulfilled_at"?: string | null,"fulfilled_document_id"?: string | null,"id"?: string,"matter_id": string,"requested_by"?: string | null,"requested_from": string,"status"?: Database["public"]['Enums']["request_status"],"title": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"description_en"?: string | null,"due_date"?: string | null,"fulfilled_at"?: string | null,"fulfilled_document_id"?: string | null,"id"?: string,"matter_id"?: string,"requested_by"?: string | null,"requested_from"?: string,"status"?: Database["public"]['Enums']["request_status"],"title"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_requests_fulfilled_document_id_fkey"
      columns: ["fulfilled_document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_requests_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_requests_requested_from_fkey"
      columns: ["requested_from"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"documents": {
                  Row: {
                    "category": string | null,"created_at": string,"deleted_at": string | null,"display_name": string,"external_drive_id": string | null,"external_etag": string | null,"external_item_id": string | null,"folder": Database["public"]['Enums']["document_folder"],"id": string,"last_synced_at": string | null,"matter_id": string,"mime_type": string | null,"provider": Database["public"]['Enums']["document_provider"],"scan_status": Database["public"]['Enums']["scan_status"],"sha256": string | null,"size_bytes": number | null,"status": Database["public"]['Enums']["document_status"],"storage_path": string | null,"updated_at": string,"uploaded_at": string,"uploaded_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name": string,"external_drive_id"?: string | null,"external_etag"?: string | null,"external_item_id"?: string | null,"folder"?: Database["public"]['Enums']["document_folder"],"id"?: string,"last_synced_at"?: string | null,"matter_id": string,"mime_type"?: string | null,"provider": Database["public"]['Enums']["document_provider"],"scan_status"?: Database["public"]['Enums']["scan_status"],"sha256"?: string | null,"size_bytes"?: number | null,"status"?: Database["public"]['Enums']["document_status"],"storage_path"?: string | null,"updated_at"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"display_name"?: string,"external_drive_id"?: string | null,"external_etag"?: string | null,"external_item_id"?: string | null,"folder"?: Database["public"]['Enums']["document_folder"],"id"?: string,"last_synced_at"?: string | null,"matter_id"?: string,"mime_type"?: string | null,"provider"?: Database["public"]['Enums']["document_provider"],"scan_status"?: Database["public"]['Enums']["scan_status"],"sha256"?: string | null,"size_bytes"?: number | null,"status"?: Database["public"]['Enums']["document_status"],"storage_path"?: string | null,"updated_at"?: string,"uploaded_at"?: string,"uploaded_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"external_accounts": {
                  Row: {
                    "created_at": string,"external_id": string,"external_region": string | null,"id": string,"metadata": NonNullable<Json>,"provider": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"external_id": string,"external_region"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"provider": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"external_id"?: string,"external_region"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"provider"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "external_accounts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "amount_total": number,"balance_due": number,"clio_bill_id": string | null,"clio_state": string | null,"created_at": string,"currency": string,"due_at": string | null,"id": string,"invoice_number": string,"issued_at": string | null,"last_synced_at": string | null,"matter_id": string,"status": Database["public"]['Enums']["invoice_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_total": number,"balance_due": number,"clio_bill_id"?: string | null,"clio_state"?: string | null,"created_at"?: string,"currency"?: string,"due_at"?: string | null,"id"?: string,"invoice_number": string,"issued_at"?: string | null,"last_synced_at"?: string | null,"matter_id": string,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string
                  }
                  Update: {
                    "amount_total"?: number,"balance_due"?: number,"clio_bill_id"?: string | null,"clio_state"?: string | null,"created_at"?: string,"currency"?: string,"due_at"?: string | null,"id"?: string,"invoice_number"?: string,"issued_at"?: string | null,"last_synced_at"?: string | null,"matter_id"?: string,"status"?: Database["public"]['Enums']["invoice_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_access": {
                  Row: {
                    "access_level": Database["public"]['Enums']["access_level"],"granted_at": string,"granted_by": string | null,"id": string,"matter_id": string,"revoke_reason": string | null,"revoked_at": string | null,"revoked_by": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_level"?: Database["public"]['Enums']["access_level"],"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"matter_id": string,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"user_id": string
                  }
                  Update: {
                    "access_level"?: Database["public"]['Enums']["access_level"],"granted_at"?: string,"granted_by"?: string | null,"id"?: string,"matter_id"?: string,"revoke_reason"?: string | null,"revoked_at"?: string | null,"revoked_by"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_access_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_access_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_access_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_access_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_deliverables": {
                  Row: {
                    "created_at": string,"created_by": string | null,"delivered_at": string | null,"description": string | null,"due_date": string | null,"id": string,"matter_id": string,"owner_id": string | null,"status": string,"title": string,"updated_at": string,"visible_to_client": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"matter_id": string,"owner_id"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"delivered_at"?: string | null,"description"?: string | null,"due_date"?: string | null,"id"?: string,"matter_id"?: string,"owner_id"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_deliverables_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_deliverables_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_deliverables_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_field_values": {
                  Row: {
                    "field_id": string,"matter_id": string,"updated_at": string,"updated_by": string | null,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "field_id": string,"matter_id": string,"updated_at"?: string,"updated_by"?: string | null,"value": string
                  }
                  Update: {
                    "field_id"?: string,"matter_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_field_values_field_id_fkey"
      columns: ["field_id"]
isOneToOne: false
      referencedRelation: "matter_type_fields"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_field_values_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_field_values_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_saved_views": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"query": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id"?: string,"query": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"query"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_saved_views_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_tag_links": {
                  Row: {
                    "created_at": string,"created_by": string | null,"matter_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"matter_id": string,"tag_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"matter_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_tag_links_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_tag_links_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_tag_links_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "matter_tags"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_tags": {
                  Row: {
                    "color": string,"created_at": string,"id": string,"is_active": boolean,"name_en": string,"name_fr": string,"position": number,"updated_at": string,"visible_to_client": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en": string,"name_fr": string,"position"?: number,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en"?: string,"name_fr"?: string,"position"?: number,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"matter_team": {
                  Row: {
                    "created_at": string,"matter_id": string,"role": Database["public"]['Enums']["team_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"matter_id": string,"role"?: Database["public"]['Enums']["team_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"matter_id"?: string,"role"?: Database["public"]['Enums']["team_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_team_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matter_team_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_timeline_steps": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"description": string | null,"description_en": string | null,"id": string,"is_completed": boolean,"matter_id": string,"position": number,"title": string,"title_en": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"description_en"?: string | null,"id"?: string,"is_completed"?: boolean,"matter_id": string,"position": number,"title": string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"description_en"?: string | null,"id"?: string,"is_completed"?: boolean,"matter_id"?: string,"position"?: number,"title"?: string,"title_en"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_timeline_steps_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_type_documents": {
                  Row: {
                    "created_at": string,"description_en": string | null,"description_fr": string | null,"id": string,"matter_type_id": string,"position": number,"title_en": string,"title_fr": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"matter_type_id": string,"position": number,"title_en": string,"title_fr": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"matter_type_id"?: string,"position"?: number,"title_en"?: string,"title_fr"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_type_documents_matter_type_id_fkey"
      columns: ["matter_type_id"]
isOneToOne: false
      referencedRelation: "matter_types"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_type_fields": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"label_en": string,"label_fr": string,"matter_type_id": string,"position": number,"updated_at": string,"visible_to_client": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"label_en": string,"label_fr": string,"matter_type_id": string,"position": number,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"label_en"?: string,"label_fr"?: string,"matter_type_id"?: string,"position"?: number,"updated_at"?: string,"visible_to_client"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_type_fields_matter_type_id_fkey"
      columns: ["matter_type_id"]
isOneToOne: false
      referencedRelation: "matter_types"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_type_steps": {
                  Row: {
                    "created_at": string,"description_en": string | null,"description_fr": string | null,"id": string,"matter_type_id": string,"position": number,"title_en": string,"title_fr": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"matter_type_id": string,"position": number,"title_en": string,"title_fr": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"id"?: string,"matter_type_id"?: string,"position"?: number,"title_en"?: string,"title_fr"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matter_type_steps_matter_type_id_fkey"
      columns: ["matter_type_id"]
isOneToOne: false
      referencedRelation: "matter_types"
      referencedColumns: ["id"]
    }
                  ]
                },"matter_types": {
                  Row: {
                    "code": string,"created_at": string,"id": string,"is_active": boolean,"name_en": string,"name_fr": string,"position": number,"practice_group": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en": string,"name_fr": string,"position"?: number,"practice_group": string,"updated_at"?: string
                  }
                  Update: {
                    "code"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en"?: string,"name_fr"?: string,"position"?: number,"practice_group"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"matters": {
                  Row: {
                    "client_name": string | null,"clio_matter_id": string | null,"closed_at": string | null,"created_at": string,"description": string | null,"display_number": string | null,"id": string,"is_mock": boolean,"last_synced_at": string | null,"matter_type_id": string | null,"office_id": string | null,"opened_at": string | null,"practice_area": string | null,"progress_percent": number | null,"purged_at": string | null,"responsible_name": string | null,"responsible_staff_id": string | null,"status": Database["public"]['Enums']["matter_status"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_name"?: string | null,"clio_matter_id"?: string | null,"closed_at"?: string | null,"created_at"?: string,"description"?: string | null,"display_number"?: string | null,"id"?: string,"is_mock"?: boolean,"last_synced_at"?: string | null,"matter_type_id"?: string | null,"office_id"?: string | null,"opened_at"?: string | null,"practice_area"?: string | null,"progress_percent"?: number | null,"purged_at"?: string | null,"responsible_name"?: string | null,"responsible_staff_id"?: string | null,"status"?: Database["public"]['Enums']["matter_status"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "client_name"?: string | null,"clio_matter_id"?: string | null,"closed_at"?: string | null,"created_at"?: string,"description"?: string | null,"display_number"?: string | null,"id"?: string,"is_mock"?: boolean,"last_synced_at"?: string | null,"matter_type_id"?: string | null,"office_id"?: string | null,"opened_at"?: string | null,"practice_area"?: string | null,"progress_percent"?: number | null,"purged_at"?: string | null,"responsible_name"?: string | null,"responsible_staff_id"?: string | null,"status"?: Database["public"]['Enums']["matter_status"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matters_matter_type_id_fkey"
      columns: ["matter_type_id"]
isOneToOne: false
      referencedRelation: "matter_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matters_office_id_fkey"
      columns: ["office_id"]
isOneToOne: false
      referencedRelation: "offices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matters_responsible_staff_id_fkey"
      columns: ["responsible_staff_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_attachments": {
                  Row: {
                    "document_id": string,"message_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "document_id": string,"message_id": string
                  }
                  Update: {
                    "document_id"?: string,"message_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_attachments_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "message_attachments_message_id_fkey"
      columns: ["message_id"]
isOneToOne: false
      referencedRelation: "messages"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"conversation_id": string,"created_at": string,"id": string,"sender_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"conversation_id": string,"created_at"?: string,"id"?: string,"sender_id": string
                  }
                  Update: {
                    "body"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"sender_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_preferences": {
                  Row: {
                    "email_enabled": boolean,"in_app_enabled": boolean,"sms_enabled": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email_enabled"?: boolean,"in_app_enabled"?: boolean,"sms_enabled"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "email_enabled"?: boolean,"in_app_enabled"?: boolean,"sms_enabled"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "action_url": string | null,"body": string | null,"created_at": string,"emailed_at": string | null,"id": string,"matter_id": string | null,"priority": Database["public"]['Enums']["notification_priority"],"read_at": string | null,"reference_id": string | null,"reference_type": string | null,"title": string,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_url"?: string | null,"body"?: string | null,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"matter_id"?: string | null,"priority"?: Database["public"]['Enums']["notification_priority"],"read_at"?: string | null,"reference_id"?: string | null,"reference_type"?: string | null,"title": string,"type": Database["public"]['Enums']["notification_type"],"user_id": string
                  }
                  Update: {
                    "action_url"?: string | null,"body"?: string | null,"created_at"?: string,"emailed_at"?: string | null,"id"?: string,"matter_id"?: string | null,"priority"?: Database["public"]['Enums']["notification_priority"],"read_at"?: string | null,"reference_id"?: string | null,"reference_type"?: string | null,"title"?: string,"type"?: Database["public"]['Enums']["notification_type"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"offices": {
                  Row: {
                    "address": string | null,"city": string,"created_at": string,"id": string,"is_active": boolean,"name_en": string,"name_fr": string,"position": number,"province": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city": string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en": string,"name_fr": string,"position"?: number,"province": string,"timezone": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"city"?: string,"created_at"?: string,"id"?: string,"is_active"?: boolean,"name_en"?: string,"name_fr"?: string,"position"?: number,"province"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"organization_members": {
                  Row: {
                    "created_at": string,"organization_id": string,"role": Database["public"]['Enums']["org_member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"organization_id": string,"role"?: Database["public"]['Enums']["org_member_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"organization_id"?: string,"role"?: Database["public"]['Enums']["org_member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_members_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "clio_contact_id": string | null,"created_at": string,"id": string,"name": string,"type": Database["public"]['Enums']["org_type"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "clio_contact_id"?: string | null,"created_at"?: string,"id"?: string,"name": string,"type"?: Database["public"]['Enums']["org_type"],"updated_at"?: string
                  }
                  Update: {
                    "clio_contact_id"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"type"?: Database["public"]['Enums']["org_type"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"created_at": string,"currency": string,"failure_code": string | null,"id": string,"idempotency_key": string,"invoice_id": string,"payer_id": string | null,"provider": string,"provider_reference": string | null,"status": Database["public"]['Enums']["payment_status"],"succeeded_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"currency"?: string,"failure_code"?: string | null,"id"?: string,"idempotency_key": string,"invoice_id": string,"payer_id"?: string | null,"provider": string,"provider_reference"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"succeeded_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"currency"?: string,"failure_code"?: string | null,"id"?: string,"idempotency_key"?: string,"invoice_id"?: string,"payer_id"?: string | null,"provider"?: string,"provider_reference"?: string | null,"status"?: Database["public"]['Enums']["payment_status"],"succeeded_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_invoice_id_fkey"
      columns: ["invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_payer_id_fkey"
      columns: ["payer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "client_number": string | null,"created_at": string,"email": string,"first_name": string | null,"id": string,"last_name": string | null,"last_seen_at": string | null,"phone": string | null,"preferred_language": string,"role": Database["public"]['Enums']["app_role"],"status": Database["public"]['Enums']["user_status"],"title": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_number"?: string | null,"created_at"?: string,"email": string,"first_name"?: string | null,"id": string,"last_name"?: string | null,"last_seen_at"?: string | null,"phone"?: string | null,"preferred_language"?: string,"role"?: Database["public"]['Enums']["app_role"],"status"?: Database["public"]['Enums']["user_status"],"title"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "client_number"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string | null,"id"?: string,"last_name"?: string | null,"last_seen_at"?: string | null,"phone"?: string | null,"preferred_language"?: string,"role"?: Database["public"]['Enums']["app_role"],"status"?: Database["public"]['Enums']["user_status"],"title"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"service_catalog": {
                  Row: {
                    "amount": number,"created_at": string,"description_en": string | null,"description_fr": string | null,"domain": string,"id": string,"is_active": boolean,"is_mock": boolean,"name_en": string,"name_fr": string,"position": number,"pricing": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"domain"?: string,"id"?: string,"is_active"?: boolean,"is_mock"?: boolean,"name_en": string,"name_fr": string,"position"?: number,"pricing": string,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"description_en"?: string | null,"description_fr"?: string | null,"domain"?: string,"id"?: string,"is_active"?: boolean,"is_mock"?: boolean,"name_en"?: string,"name_fr"?: string,"position"?: number,"pricing"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"signature_requests": {
                  Row: {
                    "created_at": string,"document_id": string,"due_at": string | null,"id": string,"matter_id": string,"provider": string,"provider_envelope_id": string | null,"requested_by": string | null,"sent_at": string | null,"signed_at": string | null,"signer_id": string,"status": Database["public"]['Enums']["signature_status"],"updated_at": string,"viewed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_id": string,"due_at"?: string | null,"id"?: string,"matter_id": string,"provider"?: string,"provider_envelope_id"?: string | null,"requested_by"?: string | null,"sent_at"?: string | null,"signed_at"?: string | null,"signer_id": string,"status"?: Database["public"]['Enums']["signature_status"],"updated_at"?: string,"viewed_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"document_id"?: string,"due_at"?: string | null,"id"?: string,"matter_id"?: string,"provider"?: string,"provider_envelope_id"?: string | null,"requested_by"?: string | null,"sent_at"?: string | null,"signed_at"?: string | null,"signer_id"?: string,"status"?: Database["public"]['Enums']["signature_status"],"updated_at"?: string,"viewed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "signature_requests_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "signature_requests_matter_id_fkey"
      columns: ["matter_id"]
isOneToOne: false
      referencedRelation: "matters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "signature_requests_requested_by_fkey"
      columns: ["requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "signature_requests_signer_id_fkey"
      columns: ["signer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_offices": {
                  Row: {
                    "created_at": string,"is_primary": boolean,"office_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"is_primary"?: boolean,"office_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"is_primary"?: boolean,"office_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_offices_office_id_fkey"
      columns: ["office_id"]
isOneToOne: false
      referencedRelation: "offices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_offices_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"tax_rates": {
                  Row: {
                    "created_at": string,"effective_from": string,"effective_to": string | null,"id": string,"needs_verification": boolean,"province": string,"rate": number,"tax_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"effective_from": string,"effective_to"?: string | null,"id"?: string,"needs_verification"?: boolean,"province": string,"rate": number,"tax_code": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"effective_from"?: string,"effective_to"?: string | null,"id"?: string,"needs_verification"?: boolean,"province"?: string,"rate"?: number,"tax_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "ai_complete":
{ Args: { "p_chars_out": number,"p_ok": boolean,"p_usage": string }; Returns: undefined
                           },
"ai_month_usage":
{ Args: Record<PropertyKey, never>; Returns: {
              "cap_cents": number,"cost_cents": number,"requests": number
            }[]
                           },
"ai_reserve":
{ Args: { "p_chars_in": number,"p_contract": string,"p_kind": string,"p_mock": boolean }; Returns: string
                           },
"authorize_staff_provisioning":
{ Args: { "p_actor": string,"p_email": string,"p_role": Database["public"]['Enums']["app_role"] }; Returns: undefined
                           },
"calendar_connection_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "connected_at": string,"first_name": string,"is_mock": boolean,"last_error": string,"last_name": string,"last_sync_at": string,"reminders_enabled": boolean,"status": string,"title": string,"user_id": string
            }[]
                           },
"calendar_connections_for_sync":
{ Args: Record<PropertyKey, never>; Returns: {
              "is_mock": boolean,"reminders_calendar_id": string,"reminders_enabled": boolean,"user_id": string
            }[]
                           },
"calendar_disconnect":
{ Args: { "p_user": string }; Returns: boolean
                           },
"calendar_read_tokens":
{ Args: { "p_user": string }; Returns: string
                           },
"calendar_reminder_events_of":
{ Args: { "p_user": string }; Returns: {
              "court_date_id": string,"external_event_id": string,"offset_days": number
            }[]
                           },
"calendar_reminder_plan":
{ Args: { "p_user": string }; Returns: {
              "court_date_id": string,"current_start": string,"desired_start": string,"display_number": string,"external_event_id": string,"kind": string,"offset_days": number,"timezone": string
            }[]
                           },
"calendar_reminder_record":
{ Args: { "p_court_date": string,"p_event_id": string,"p_offset": number,"p_starts": string,"p_user": string }; Returns: undefined
                           },
"calendar_report_error":
{ Args: { "p_error": string,"p_user": string }; Returns: undefined
                           },
"calendar_save_connection":
{ Args: { "p_is_mock": boolean,"p_payload": string,"p_scopes": (string)[],"p_user": string }; Returns: undefined
                           },
"calendar_set_reminder_calendar":
{ Args: { "p_calendar_id": string,"p_user": string }; Returns: undefined
                           },
"calendar_set_reminders":
{ Args: { "p_enabled": boolean }; Returns: boolean
                           },
"calendar_store_busy":
{ Args: { "p_blocks": Json,"p_from": string,"p_to": string,"p_user": string }; Returns: number
                           },
"calendar_update_tokens":
{ Args: { "p_payload": string,"p_user": string }; Returns: boolean
                           },
"claim_court_date_reminder":
{ Args: { "p_court_date": string,"p_kind": string,"p_user": string }; Returns: boolean
                           },
"client_contract":
{ Args: { "p_contract": string }; Returns: Json
                           },
"client_contract_accept":
{ Args: { "p_contract": string,"p_name": string }; Returns: undefined
                           },
"client_contract_decline":
{ Args: { "p_contract": string,"p_reason": string }; Returns: undefined
                           },
"client_contract_viewed":
{ Args: { "p_contract": string }; Returns: undefined
                           },
"client_contracts":
{ Args: Record<PropertyKey, never>; Returns: {
              "accepted_at": string,"id": string,"language": string,"sent_at": string,"signing_mode": string,"status": string,"title": string,"viewed_at": string
            }[]
                           },
"client_court_dates":
{ Args: { "p_matter"?: string }; Returns: {
              "all_day": boolean,"client_instructions": string,"court_address": string,"court_name_en": string,"court_name_fr": string,"display_number": string,"ends_at": string,"id": string,"kind": string,"matter_id": string,"mode": string,"room": string,"starts_at": string,"status": string,"timezone": string,"virtual_link": string
            }[]
                           },
"client_dashboard_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "active_matters": number,"outstanding_balance": number,"pending_documents": number,"unread_messages": number
            }[]
                           },
"client_upload_chunk":
{ Args: { "p_id": string,"p_idx": number }; Returns: string
                           },
"client_upload_claim":
{ Args: { "p_limit"?: number }; Returns: {
              "chunk_indexes": (number)[],"clio_matter_id": string,"declared_type": string,"file_name": string,"id": string,"matter_id": string,"size_bytes": number
            }[]
                           },
"client_upload_confirm":
{ Args: { "p_id": string }; Returns: undefined
                           },
"client_upload_create":
{ Args: { "p_file_name": string,"p_matter": string,"p_request": string,"p_size": number,"p_type": string }; Returns: string
                           },
"client_upload_expire":
{ Args: Record<PropertyKey, never>; Returns: {
              "id": string,"outcome": string
            }[]
                           },
"client_upload_put_chunk":
{ Args: { "p_base64": string,"p_id": string,"p_index": number }; Returns: undefined
                           },
"client_upload_result":
{ Args: { "p_clio_id": string,"p_error": string,"p_id": string,"p_outcome": string,"p_sha256": string }; Returns: undefined
                           },
"clio_agenda_mark":
{ Args: { "p_at": string,"p_matter": string }; Returns: undefined
                           },
"clio_agenda_next":
{ Args: { "p_limit"?: number }; Returns: {
              "clio_matter_id": string,"matter_id": string,"office_timezone": string,"since": string
            }[]
                           },
"clio_court_calendar":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"clio_court_calendar_internal":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"contract_acquire_lock":
{ Args: { "p_contract": string }; Returns: {
              "acquired": boolean,"holder": string,"holder_name": string,"until": string
            }[]
                           },
"contract_client_account":
{ Args: { "p_contract": string }; Returns: {
              "email": string,"id": string,"linked": boolean,"name": string
            }[]
                           },
"contract_client_email_known":
{ Args: { "p_email": string }; Returns: boolean
                           },
"contract_deposit_claim":
{ Args: { "p_limit"?: number }; Returns: {
              "clio_matter_id": string,"contract_id": string,"file_name": string,"id": string,"pdf_base64": string,"previous_document_id": string,"version": number
            }[]
                           },
"contract_deposit_result":
{ Args: { "p_error": string,"p_external_id": string,"p_id": string,"p_ok": boolean }; Returns: undefined
                           },
"contract_deposit_retry":
{ Args: { "p_id": string }; Returns: undefined
                           },
"contract_link_matter":
{ Args: { "p_contract": string,"p_matter": string }; Returns: undefined
                           },
"contract_new_version":
{ Args: { "p_contract": string }; Returns: string
                           },
"contract_pdf":
{ Args: { "p_contract": string }; Returns: {
              "pdf_base64": string,"sha256": string,"version": number
            }[]
                           },
"contract_release_lock":
{ Args: { "p_contract": string }; Returns: undefined
                           },
"contract_remind":
{ Args: { "p_contract": string }; Returns: undefined
                           },
"contract_reopen":
{ Args: { "p_contract": string }; Returns: undefined
                           },
"contract_replace_lines":
{ Args: { "p_contract": string,"p_lines": Json }; Returns: undefined
                           },
"contract_restore_version":
{ Args: { "p_contract": string,"p_version": number }; Returns: number
                           },
"contract_save_version":
{ Args: { "p_contract": string,"p_label"?: string }; Returns: number
                           },
"contract_send":
{ Args: { "p_contract": string,"p_mode": string }; Returns: number
                           },
"contract_template_create_draft":
{ Args: { "p_domain": string,"p_language": string,"p_name": string,"p_sections": Json }; Returns: string
                           },
"contract_template_from_contract":
{ Args: { "p_contract": string,"p_description"?: string,"p_domain": string,"p_name": string,"p_signing": string }; Returns: string
                           },
"contract_template_publish":
{ Args: { "p_contract": string }; Returns: number
                           },
"contract_validate":
{ Args: { "p_contract": string,"p_pdf_base64": string }; Returns: string
                           },
"court_calendar_feed":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "all_day": boolean,"attendee_ids": (string)[],"clio_change": string,"clio_changed_at": string,"court_id": string,"display_number": string,"ends_at": string,"id": string,"kind": string,"matter_id": string,"office_id": string,"on_team": boolean,"practice_group": string,"room": string,"starts_at": string,"status": string,"timezone": string,"title": string,"type_code": string
            }[]
                           },
"court_date_apply_clio_change":
{ Args: { "p_change": string,"p_ends": string,"p_id": string,"p_starts": string }; Returns: boolean
                           },
"court_date_busy_conflicts":
{ Args: { "p_from": string,"p_to": string }; Returns: {
              "court_date_id": string,"user_id": string
            }[]
                           },
"court_date_import_clio":
{ Args: { "p_all_day": boolean,"p_ends_at": string,"p_entry_id": string,"p_kind": string,"p_matter": string,"p_starts_at": string,"p_timezone": string }; Returns: string
                           },
"current_session_role":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["app_role"]
                           },
"integration_disconnect":
{ Args: { "p_provider": string,"p_region": string }; Returns: undefined
                           },
"integration_read_tokens":
{ Args: { "p_provider": string,"p_region": string }; Returns: string
                           },
"integration_report":
{ Args: { "p_error"?: string,"p_ok": boolean,"p_provider": string,"p_region": string }; Returns: undefined
                           },
"integration_save_tokens":
{ Args: { "p_actor"?: string,"p_payload": string,"p_provider": string,"p_region": string,"p_scopes": (string)[] }; Returns: undefined
                           },
"integration_status_list":
{ Args: Record<PropertyKey, never>; Returns: {
              "connected_at": string,"last_error": string,"last_sync_at": string,"provider": string,"region": string,"status": string
            }[]
                           },
"join_conversation":
{ Args: { "p_conversation": string }; Returns: boolean
                           },
"list_audit_events":
{ Args: { "p_before"?: string,"p_limit"?: number,"p_matter_id"?: string }; Returns: unknown[]
                          SetofOptions: {
        from: "*"
        to: "events"
        isOneToOne: false
        isSetofReturn: true
      } },
"list_matter_access":
{ Args: { "p_matter": string }; Returns: {
              "access_level": Database["public"]['Enums']["access_level"],
"granted_at": string,
"granted_by": string | null,
"id": string,
"matter_id": string,
"revoke_reason": string | null,
"revoked_at": string | null,
"revoked_by": string | null,
"user_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "matter_access"
        isOneToOne: false
        isSetofReturn: true
      } },
"matter_clio_id":
{ Args: { "p_matter": string }; Returns: string
                           },
"matter_permissions":
{ Args: { "p_matter": string }; Returns: {
              "can_read": boolean,"can_write": boolean
            }[]
                           },
"move_timeline_step":
{ Args: { "p_direction": number,"p_step": string }; Returns: boolean
                           },
"my_calendar_connection":
{ Args: Record<PropertyKey, never>; Returns: {
              "connected_at": string,"is_mock": boolean,"last_error": string,"last_sync_at": string,"reminders_enabled": boolean,"status": string
            }[]
                           },
"rate_limit_check":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"rate_limit_hit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"record_audit_event":
{ Args: { "p_action": string,"p_actor_id"?: string,"p_ip"?: unknown,"p_matter_id"?: string,"p_metadata"?: Json,"p_request_id"?: string,"p_resource_id"?: string,"p_resource_type": string,"p_user_agent"?: string }; Returns: number
                           },
"revoke_user_sessions":
{ Args: { "p_user": string }; Returns: number
                           },
"set_clio_court_calendar":
{ Args: { "p_calendar_id": number }; Returns: undefined
                           },
"set_staff_offices":
{ Args: { "p_others": (string)[],"p_primary": string,"p_user": string }; Returns: undefined
                           },
"staff_client_uploads":
{ Args: { "p_matter": string }; Returns: {
              "clio_document_id": string,"clio_file_name": string,"confirmation_number": string,"created_at": string,"declared_type": string,"deposited_at": string,"file_name": string,"id": string,"last_error": string,"request_title": string,"size_bytes": number,"status": string,"uploader_name": string
            }[]
                           },
"touch_session":
{ Args: Record<PropertyKey, never>; Returns: string
                           }
          }
          Enums: {
            "access_level": "read"|"read_write","app_role": "client"|"staff"|"firm_admin","appointment_status": "scheduled"|"completed"|"cancelled","conversation_scope": "matter"|"general","document_folder": "shared"|"client_upload"|"signed"|"internal","document_provider": "sharepoint"|"clio"|"supabase_storage"|"imanage","document_status": "uploaded"|"in_review"|"accepted"|"rejected"|"pending_signature"|"signed","invitation_status": "pending"|"accepted"|"expired"|"revoked","invoice_status": "due"|"overdue"|"paid"|"void","matter_status": "open"|"action_required"|"on_hold"|"closed","notification_priority": "urgent"|"info"|"success","notification_type": "document_requested"|"document_received"|"new_document"|"new_message"|"appointment_scheduled"|"appointment_reminder"|"matter_status_changed"|"matter_completed"|"invoice_issued"|"payment_received"|"signature_required"|"security_alert"|"court_date_reminder"|"contract_sent"|"court_date_changed","org_member_role": "owner"|"member","org_type": "client_organization"|"partner","payment_status": "pending"|"processing"|"succeeded"|"failed"|"refunded"|"cancelled","request_status": "pending"|"fulfilled"|"overdue"|"cancelled","scan_status": "pending"|"clean"|"infected"|"failed"|"not_required","signature_status": "to_sign"|"sent"|"viewed"|"signed"|"declined"|"expired","team_role": "responsible"|"originating"|"collaborator"|"assistant","user_status": "invited"|"active"|"suspended"|"deactivated"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "access_level": ["read", "read_write"],"app_role": ["client", "staff", "firm_admin"],"appointment_status": ["scheduled", "completed", "cancelled"],"conversation_scope": ["matter", "general"],"document_folder": ["shared", "client_upload", "signed", "internal"],"document_provider": ["sharepoint", "clio", "supabase_storage", "imanage"],"document_status": ["uploaded", "in_review", "accepted", "rejected", "pending_signature", "signed"],"invitation_status": ["pending", "accepted", "expired", "revoked"],"invoice_status": ["due", "overdue", "paid", "void"],"matter_status": ["open", "action_required", "on_hold", "closed"],"notification_priority": ["urgent", "info", "success"],"notification_type": ["document_requested", "document_received", "new_document", "new_message", "appointment_scheduled", "appointment_reminder", "matter_status_changed", "matter_completed", "invoice_issued", "payment_received", "signature_required", "security_alert", "court_date_reminder", "contract_sent", "court_date_changed"],"org_member_role": ["owner", "member"],"org_type": ["client_organization", "partner"],"payment_status": ["pending", "processing", "succeeded", "failed", "refunded", "cancelled"],"request_status": ["pending", "fulfilled", "overdue", "cancelled"],"scan_status": ["pending", "clean", "infected", "failed", "not_required"],"signature_status": ["to_sign", "sent", "viewed", "signed", "declined", "expired"],"team_role": ["responsible", "originating", "collaborator", "assistant"],"user_status": ["invited", "active", "suspended", "deactivated"]
          }
        }
} as const
