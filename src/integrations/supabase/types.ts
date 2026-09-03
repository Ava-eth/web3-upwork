export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      account_types: {
        Row: {
          account_type: string
          address: string
          created_at: string
          id: string
        }
        Insert: {
          account_type: string
          address: string
          created_at?: string
          id?: string
        }
        Update: {
          account_type?: string
          address?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      admin_wallets: {
        Row: {
          added_by: string | null
          address: string
          created_at: string
          id: string
          is_master: boolean
          label: string | null
        }
        Insert: {
          added_by?: string | null
          address: string
          created_at?: string
          id?: string
          is_master?: boolean
          label?: string | null
        }
        Update: {
          added_by?: string | null
          address?: string
          created_at?: string
          id?: string
          is_master?: boolean
          label?: string | null
        }
        Relationships: []
      }
      appeal_evidence: {
        Row: {
          appeal_id: string
          created_at: string
          description: string | null
          id: string
          submitter_address: string
          title: string
          url: string | null
        }
        Insert: {
          appeal_id: string
          created_at?: string
          description?: string | null
          id?: string
          submitter_address: string
          title: string
          url?: string | null
        }
        Update: {
          appeal_id?: string
          created_at?: string
          description?: string | null
          id?: string
          submitter_address?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appeal_evidence_appeal_id_fkey"
            columns: ["appeal_id"]
            isOneToOne: false
            referencedRelation: "appeals"
            referencedColumns: ["id"]
          },
        ]
      }
      appeal_proofs: {
        Row: {
          attachment_url: string | null
          created_at: string
          id: string
          milestone_id: string
          proof_text: string
          submitter_address: string
          submitter_role: string
          tx_hash: string | null
        }
        Insert: {
          attachment_url?: string | null
          created_at?: string
          id?: string
          milestone_id: string
          proof_text: string
          submitter_address: string
          submitter_role: string
          tx_hash?: string | null
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          id?: string
          milestone_id?: string
          proof_text?: string
          submitter_address?: string
          submitter_role?: string
          tx_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appeal_proofs_milestone_id_fkey"
            columns: ["milestone_id"]
            isOneToOne: false
            referencedRelation: "milestone_escrows"
            referencedColumns: ["milestone_id"]
          },
        ]
      }
      appeals: {
        Row: {
          appeal_type: string
          assigned_admin: string | null
          client_address: string
          created_at: string
          freelancer_address: string | null
          id: string
          job_id: string
          opened_by: string
          reason: string
          resolution: string | null
          resolution_client_refund_percent: number | null
          resolution_freelancer_payment_percent: number | null
          resolved_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          appeal_type?: string
          assigned_admin?: string | null
          client_address: string
          created_at?: string
          freelancer_address?: string | null
          id?: string
          job_id: string
          opened_by: string
          reason: string
          resolution?: string | null
          resolution_client_refund_percent?: number | null
          resolution_freelancer_payment_percent?: number | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          appeal_type?: string
          assigned_admin?: string | null
          client_address?: string
          created_at?: string
          freelancer_address?: string | null
          id?: string
          job_id?: string
          opened_by?: string
          reason?: string
          resolution?: string | null
          resolution_client_refund_percent?: number | null
          resolution_freelancer_payment_percent?: number | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appeals_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      builders: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          organisation_id: string
          status: string
          updated_at: string
          wallet_address: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          organisation_id: string
          status?: string
          updated_at?: string
          wallet_address?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          organisation_id?: string
          status?: string
          updated_at?: string
          wallet_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "builders_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      chainhub_campaigns: {
        Row: {
          banner_url: string | null
          category: string
          created_at: string
          description: string
          ends_at: string | null
          id: string
          organization_id: string | null
          owner_address: string
          participant_count: number
          reward_pool_usdc: number | null
          reward_summary: string | null
          starts_at: string | null
          status: string
          submission_count: number
          title: string
          updated_at: string
          visibility: string
        }
        Insert: {
          banner_url?: string | null
          category?: string
          created_at?: string
          description: string
          ends_at?: string | null
          id?: string
          organization_id?: string | null
          owner_address: string
          participant_count?: number
          reward_pool_usdc?: number | null
          reward_summary?: string | null
          starts_at?: string | null
          status?: string
          submission_count?: number
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          banner_url?: string | null
          category?: string
          created_at?: string
          description?: string
          ends_at?: string | null
          id?: string
          organization_id?: string | null
          owner_address?: string
          participant_count?: number
          reward_pool_usdc?: number | null
          reward_summary?: string | null
          starts_at?: string | null
          status?: string
          submission_count?: number
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "chainhub_campaigns_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      chainhub_reputation: {
        Row: {
          address: string
          campaigns_joined: number
          community_level: number
          contribution_score: number
          created_at: string
          endorsements: number
          humanity_score: number
          stars: number
          tasks_completed: number
          updated_at: string
          xp: number
        }
        Insert: {
          address: string
          campaigns_joined?: number
          community_level?: number
          contribution_score?: number
          created_at?: string
          endorsements?: number
          humanity_score?: number
          stars?: number
          tasks_completed?: number
          updated_at?: string
          xp?: number
        }
        Update: {
          address?: string
          campaigns_joined?: number
          community_level?: number
          contribution_score?: number
          created_at?: string
          endorsements?: number
          humanity_score?: number
          stars?: number
          tasks_completed?: number
          updated_at?: string
          xp?: number
        }
        Relationships: []
      }
      chainhub_requirements: {
        Row: {
          campaign_id: string
          config: Json
          created_at: string
          id: string
          is_active: boolean
          operator: string
          order_index: number
          task_id: string | null
          type: string
          updated_at: string
        }
        Insert: {
          campaign_id: string
          config?: Json
          created_at?: string
          id?: string
          is_active?: boolean
          operator?: string
          order_index?: number
          task_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          config?: Json
          created_at?: string
          id?: string
          is_active?: boolean
          operator?: string
          order_index?: number
          task_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chainhub_requirements_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "chainhub_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chainhub_requirements_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "chainhub_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      chainhub_submissions: {
        Row: {
          awarded_amount: number | null
          awarded_reward_type: string | null
          campaign_id: string
          created_at: string
          id: string
          proof_text: string | null
          proof_url: string | null
          reviewer_address: string | null
          reviewer_notes: string | null
          status: string
          submitter_address: string
          task_id: string
          updated_at: string
        }
        Insert: {
          awarded_amount?: number | null
          awarded_reward_type?: string | null
          campaign_id: string
          created_at?: string
          id?: string
          proof_text?: string | null
          proof_url?: string | null
          reviewer_address?: string | null
          reviewer_notes?: string | null
          status?: string
          submitter_address: string
          task_id: string
          updated_at?: string
        }
        Update: {
          awarded_amount?: number | null
          awarded_reward_type?: string | null
          campaign_id?: string
          created_at?: string
          id?: string
          proof_text?: string | null
          proof_url?: string | null
          reviewer_address?: string | null
          reviewer_notes?: string | null
          status?: string
          submitter_address?: string
          task_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chainhub_submissions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "chainhub_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chainhub_submissions_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "chainhub_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      chainhub_tasks: {
        Row: {
          campaign_id: string
          contribution_type: string
          created_at: string
          description: string
          id: string
          order_index: number
          reward_amount: number | null
          reward_metadata: Json | null
          reward_type: string
          submission_limit: number | null
          title: string
          updated_at: string
        }
        Insert: {
          campaign_id: string
          contribution_type?: string
          created_at?: string
          description: string
          id?: string
          order_index?: number
          reward_amount?: number | null
          reward_metadata?: Json | null
          reward_type?: string
          submission_limit?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          contribution_type?: string
          created_at?: string
          description?: string
          id?: string
          order_index?: number
          reward_amount?: number | null
          reward_metadata?: Json | null
          reward_type?: string
          submission_limit?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chainhub_tasks_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "chainhub_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      client_contacts: {
        Row: {
          company: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          organisation_id: string
          updated_at: string
        }
        Insert: {
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          organisation_id: string
          updated_at?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          organisation_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_contacts_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      custodial_balances: {
        Row: {
          amount: number
          chain_id: number
          id: string
          owner_address: string
          token_symbol: string
          updated_at: string
        }
        Insert: {
          amount?: number
          chain_id: number
          id?: string
          owner_address: string
          token_symbol: string
          updated_at?: string
        }
        Update: {
          amount?: number
          chain_id?: number
          id?: string
          owner_address?: string
          token_symbol?: string
          updated_at?: string
        }
        Relationships: []
      }
      custodial_transactions: {
        Row: {
          amount: number
          chain_id: number | null
          created_at: string
          id: string
          kind: string
          note: string | null
          owner_address: string
          status: string
          token_symbol: string | null
          tx_hash: string | null
          work_delta: number
        }
        Insert: {
          amount?: number
          chain_id?: number | null
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          owner_address: string
          status?: string
          token_symbol?: string | null
          tx_hash?: string | null
          work_delta?: number
        }
        Update: {
          amount?: number
          chain_id?: number | null
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          owner_address?: string
          status?: string
          token_symbol?: string | null
          tx_hash?: string | null
          work_delta?: number
        }
        Relationships: []
      }
      custodial_wallets: {
        Row: {
          created_at: string
          deposit_address: string
          encrypted_key: string
          id: string
          imported: boolean
          label: string | null
          owner_address: string
        }
        Insert: {
          created_at?: string
          deposit_address: string
          encrypted_key: string
          id?: string
          imported?: boolean
          label?: string | null
          owner_address: string
        }
        Update: {
          created_at?: string
          deposit_address?: string
          encrypted_key?: string
          id?: string
          imported?: boolean
          label?: string | null
          owner_address?: string
        }
        Relationships: []
      }
      dc_campaign_rewards: {
        Row: {
          amount_cgt: number
          campaign_id: number
          claim_id: string
          created_at: string
          id: string
          participant_address: string
          tx_hash: string | null
        }
        Insert: {
          amount_cgt: number
          campaign_id: number
          claim_id: string
          created_at?: string
          id?: string
          participant_address: string
          tx_hash?: string | null
        }
        Update: {
          amount_cgt?: number
          campaign_id?: number
          claim_id?: string
          created_at?: string
          id?: string
          participant_address?: string
          tx_hash?: string | null
        }
        Relationships: []
      }
      escrow_events: {
        Row: {
          actor_address: string
          amount_usdc: number | null
          created_at: string
          from_state: string
          id: string
          job_id: string
          notes: string | null
          to_state: string
          tx_hash: string | null
        }
        Insert: {
          actor_address: string
          amount_usdc?: number | null
          created_at?: string
          from_state: string
          id?: string
          job_id: string
          notes?: string | null
          to_state: string
          tx_hash?: string | null
        }
        Update: {
          actor_address?: string
          amount_usdc?: number | null
          created_at?: string
          from_state?: string
          id?: string
          job_id?: string
          notes?: string | null
          to_state?: string
          tx_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "escrow_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      faucet_claims: {
        Row: {
          amount_work: number
          created_at: string
          id: string
          ip_address: string
          tx_hash: string | null
          wallet_address: string
        }
        Insert: {
          amount_work?: number
          created_at?: string
          id?: string
          ip_address: string
          tx_hash?: string | null
          wallet_address: string
        }
        Update: {
          amount_work?: number
          created_at?: string
          id?: string
          ip_address?: string
          tx_hash?: string | null
          wallet_address?: string
        }
        Relationships: []
      }
      featured_errand_profiles: {
        Row: {
          address: string
          avatar_url: string | null
          completed_tasks: number
          created_at: string
          display_name: string | null
          duration_hours: number
          expires_at: string | null
          id: string
          location: string | null
          price_work: number
          queue_position: number | null
          rating: number
          started_at: string | null
          status: string
          tagline: string | null
          updated_at: string
        }
        Insert: {
          address: string
          avatar_url?: string | null
          completed_tasks?: number
          created_at?: string
          display_name?: string | null
          duration_hours?: number
          expires_at?: string | null
          id?: string
          location?: string | null
          price_work?: number
          queue_position?: number | null
          rating?: number
          started_at?: string | null
          status?: string
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          avatar_url?: string | null
          completed_tasks?: number
          created_at?: string
          display_name?: string | null
          duration_hours?: number
          expires_at?: string | null
          id?: string
          location?: string | null
          price_work?: number
          queue_position?: number | null
          rating?: number
          started_at?: string | null
          status?: string
          tagline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      featured_errand_settings: {
        Row: {
          allow_renewal: boolean
          duration_hours: number
          enabled: boolean
          id: string
          price_work: number
          require_kyc: boolean
          slot_count: number
          updated_at: string
        }
        Insert: {
          allow_renewal?: boolean
          duration_hours?: number
          enabled?: boolean
          id: string
          price_work?: number
          require_kyc?: boolean
          slot_count?: number
          updated_at?: string
        }
        Update: {
          allow_renewal?: boolean
          duration_hours?: number
          enabled?: boolean
          id?: string
          price_work?: number
          require_kyc?: boolean
          slot_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      freelancer_trust_scores: {
        Row: {
          appeals_filed: number | null
          appeals_lost: number | null
          appeals_won: number | null
          average_rating: number | null
          communication_score: number | null
          completion_rate: number | null
          contract_abandonment_count: number | null
          created_at: string | null
          delivery_quality_score: number | null
          freelancer_address: string
          id: string
          jobs_completed: number | null
          last_calculated_at: string | null
          on_time_delivery_rate: number | null
          overall_score: number | null
          professionalism_score: number | null
          reputation_level: string | null
          response_time_hours: number | null
          timeliness_score: number | null
          total_earned_usdc: number | null
          total_reviews: number | null
          updated_at: string | null
        }
        Insert: {
          appeals_filed?: number | null
          appeals_lost?: number | null
          appeals_won?: number | null
          average_rating?: number | null
          communication_score?: number | null
          completion_rate?: number | null
          contract_abandonment_count?: number | null
          created_at?: string | null
          delivery_quality_score?: number | null
          freelancer_address: string
          id?: string
          jobs_completed?: number | null
          last_calculated_at?: string | null
          on_time_delivery_rate?: number | null
          overall_score?: number | null
          professionalism_score?: number | null
          reputation_level?: string | null
          response_time_hours?: number | null
          timeliness_score?: number | null
          total_earned_usdc?: number | null
          total_reviews?: number | null
          updated_at?: string | null
        }
        Update: {
          appeals_filed?: number | null
          appeals_lost?: number | null
          appeals_won?: number | null
          average_rating?: number | null
          communication_score?: number | null
          completion_rate?: number | null
          contract_abandonment_count?: number | null
          created_at?: string | null
          delivery_quality_score?: number | null
          freelancer_address?: string
          id?: string
          jobs_completed?: number | null
          last_calculated_at?: string | null
          on_time_delivery_rate?: number | null
          overall_score?: number | null
          professionalism_score?: number | null
          reputation_level?: string | null
          response_time_hours?: number | null
          timeliness_score?: number | null
          total_earned_usdc?: number | null
          total_reviews?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      job_messages: {
        Row: {
          appeal_id: string | null
          attachment_url: string | null
          body: string
          created_at: string
          id: string
          is_system: boolean
          job_id: string
          sender_address: string
          sender_role: string
        }
        Insert: {
          appeal_id?: string | null
          attachment_url?: string | null
          body: string
          created_at?: string
          id?: string
          is_system?: boolean
          job_id: string
          sender_address: string
          sender_role?: string
        }
        Update: {
          appeal_id?: string | null
          attachment_url?: string | null
          body?: string
          created_at?: string
          id?: string
          is_system?: boolean
          job_id?: string
          sender_address?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_messages_appeal_id_fkey"
            columns: ["appeal_id"]
            isOneToOne: false
            referencedRelation: "appeals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_messages_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          approved_at: string | null
          assigned_freelancer: string | null
          bond_usd: number
          budget_usdc: number | null
          cancel_reason: string | null
          client_address: string
          contract_type: string | null
          created_at: string
          currency: string | null
          description: string
          duration_weeks: number | null
          escrow_enabled: boolean | null
          escrow_state: string
          experience_level: string | null
          featured: boolean | null
          funded_amount_usdc: number
          funded_at: string | null
          funding_tx_hash: string | null
          hourly_rate_max: number | null
          hourly_rate_min: number | null
          id: string
          job_type: string | null
          location: string | null
          organization_id: string | null
          posting_fee_work: number
          rejection_reason: string | null
          release_tx_hash: string | null
          released_at: string | null
          response_deadline_at: string | null
          response_window_days: number
          started_at: string | null
          status: string
          submission_notes: string | null
          submission_url: string | null
          tags: string[]
          timeout_action: string
          title: string
          updated_at: string
          views: number | null
          work_submitted_at: string | null
        }
        Insert: {
          approved_at?: string | null
          assigned_freelancer?: string | null
          bond_usd?: number
          budget_usdc?: number | null
          cancel_reason?: string | null
          client_address: string
          contract_type?: string | null
          created_at?: string
          currency?: string | null
          description: string
          duration_weeks?: number | null
          escrow_enabled?: boolean | null
          escrow_state?: string
          experience_level?: string | null
          featured?: boolean | null
          funded_amount_usdc?: number
          funded_at?: string | null
          funding_tx_hash?: string | null
          hourly_rate_max?: number | null
          hourly_rate_min?: number | null
          id?: string
          job_type?: string | null
          location?: string | null
          organization_id?: string | null
          posting_fee_work?: number
          rejection_reason?: string | null
          release_tx_hash?: string | null
          released_at?: string | null
          response_deadline_at?: string | null
          response_window_days?: number
          started_at?: string | null
          status?: string
          submission_notes?: string | null
          submission_url?: string | null
          tags?: string[]
          timeout_action?: string
          title: string
          updated_at?: string
          views?: number | null
          work_submitted_at?: string | null
        }
        Update: {
          approved_at?: string | null
          assigned_freelancer?: string | null
          bond_usd?: number
          budget_usdc?: number | null
          cancel_reason?: string | null
          client_address?: string
          contract_type?: string | null
          created_at?: string
          currency?: string | null
          description?: string
          duration_weeks?: number | null
          escrow_enabled?: boolean | null
          escrow_state?: string
          experience_level?: string | null
          featured?: boolean | null
          funded_amount_usdc?: number
          funded_at?: string | null
          funding_tx_hash?: string | null
          hourly_rate_max?: number | null
          hourly_rate_min?: number | null
          id?: string
          job_type?: string | null
          location?: string | null
          organization_id?: string | null
          posting_fee_work?: number
          rejection_reason?: string | null
          release_tx_hash?: string | null
          released_at?: string | null
          response_deadline_at?: string | null
          response_window_days?: number
          started_at?: string | null
          status?: string
          submission_notes?: string | null
          submission_url?: string | null
          tags?: string[]
          timeout_action?: string
          title?: string
          updated_at?: string
          views?: number | null
          work_submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      kyc_attestations: {
        Row: {
          address: string
          attestation_hash: string
          contact_handle: string | null
          country: string | null
          created_at: string
          document_back_url: string | null
          document_front_url: string | null
          expires_at: string | null
          fee_work: number
          full_name: string | null
          id: string
          id_type: string | null
          provider: string
          provider_id: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          revoked_at: string | null
          selfie_url: string | null
          status: string
          updated_at: string
          verified_at: string
        }
        Insert: {
          address: string
          attestation_hash: string
          contact_handle?: string | null
          country?: string | null
          created_at?: string
          document_back_url?: string | null
          document_front_url?: string | null
          expires_at?: string | null
          fee_work?: number
          full_name?: string | null
          id?: string
          id_type?: string | null
          provider: string
          provider_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revoked_at?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          verified_at?: string
        }
        Update: {
          address?: string
          attestation_hash?: string
          contact_handle?: string | null
          country?: string | null
          created_at?: string
          document_back_url?: string | null
          document_front_url?: string | null
          expires_at?: string | null
          fee_work?: number
          full_name?: string | null
          id?: string
          id_type?: string | null
          provider?: string
          provider_id?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          revoked_at?: string | null
          selfie_url?: string | null
          status?: string
          updated_at?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kyc_attestations_address_fkey"
            columns: ["address"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["address"]
          },
        ]
      }
      milestone_escrows: {
        Row: {
          amount_cgt: number
          cancel_reason: string | null
          client_address: string
          client_approved: boolean
          created_at: string
          deadline_at: string | null
          escrow_address: string
          freelancer_address: string
          freelancer_confirmed: boolean
          id: string
          job_id: string
          milestone_id: string
          proof_hash: string | null
          proof_text: string | null
          status: string
          submitted_at: string | null
          tx_hash: string | null
          updated_at: string
        }
        Insert: {
          amount_cgt: number
          cancel_reason?: string | null
          client_address: string
          client_approved?: boolean
          created_at?: string
          deadline_at?: string | null
          escrow_address: string
          freelancer_address: string
          freelancer_confirmed?: boolean
          id?: string
          job_id: string
          milestone_id: string
          proof_hash?: string | null
          proof_text?: string | null
          status?: string
          submitted_at?: string | null
          tx_hash?: string | null
          updated_at?: string
        }
        Update: {
          amount_cgt?: number
          cancel_reason?: string | null
          client_address?: string
          client_approved?: boolean
          created_at?: string
          deadline_at?: string | null
          escrow_address?: string
          freelancer_address?: string
          freelancer_confirmed?: boolean
          id?: string
          job_id?: string
          milestone_id?: string
          proof_hash?: string | null
          proof_text?: string | null
          status?: string
          submitted_at?: string | null
          tx_hash?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "milestone_escrows_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      milestones: {
        Row: {
          amount_usdc: number
          approval_notes: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string | null
          deadline: string | null
          description: string
          id: string
          job_id: string | null
          order_index: number
          paid_at: string | null
          payment_tx_hash: string | null
          revision_count: number | null
          revision_notes: string | null
          status: string | null
          submission_files: Json | null
          submission_notes: string | null
          submitted_at: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          amount_usdc: number
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          deadline?: string | null
          description: string
          id?: string
          job_id?: string | null
          order_index?: number
          paid_at?: string | null
          payment_tx_hash?: string | null
          revision_count?: number | null
          revision_notes?: string | null
          status?: string | null
          submission_files?: Json | null
          submission_notes?: string | null
          submitted_at?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          amount_usdc?: number
          approval_notes?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string | null
          deadline?: string | null
          description?: string
          id?: string
          job_id?: string | null
          order_index?: number
          paid_at?: string | null
          payment_tx_hash?: string | null
          revision_count?: number | null
          revision_notes?: string | null
          status?: string | null
          submission_files?: Json | null
          submission_notes?: string | null
          submitted_at?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "milestones_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      organisations: {
        Row: {
          created_at: string
          description: string | null
          id: string
          logo_url: string | null
          name: string
          owner_address: string
          slug: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_address: string
          slug?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_address?: string
          slug?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      organization_trust_scores: {
        Row: {
          appeals_filed_against: number | null
          appeals_lost: number | null
          appeals_won: number | null
          average_payment_time_hours: number | null
          average_rating: number | null
          completion_rate: number | null
          created_at: string | null
          ghosting_incidents: number | null
          id: string
          last_calculated_at: string | null
          on_time_payment_rate: number | null
          organization_id: string | null
          overall_score: number | null
          payment_reliability_score: number | null
          professionalism_score: number | null
          repeat_hire_percentage: number | null
          response_time_hours: number | null
          responsiveness_score: number | null
          scope_clarity_score: number | null
          scope_creep_incidents: number | null
          total_contracts_completed: number | null
          total_contracts_posted: number | null
          total_reviews: number | null
          updated_at: string | null
        }
        Insert: {
          appeals_filed_against?: number | null
          appeals_lost?: number | null
          appeals_won?: number | null
          average_payment_time_hours?: number | null
          average_rating?: number | null
          completion_rate?: number | null
          created_at?: string | null
          ghosting_incidents?: number | null
          id?: string
          last_calculated_at?: string | null
          on_time_payment_rate?: number | null
          organization_id?: string | null
          overall_score?: number | null
          payment_reliability_score?: number | null
          professionalism_score?: number | null
          repeat_hire_percentage?: number | null
          response_time_hours?: number | null
          responsiveness_score?: number | null
          scope_clarity_score?: number | null
          scope_creep_incidents?: number | null
          total_contracts_completed?: number | null
          total_contracts_posted?: number | null
          total_reviews?: number | null
          updated_at?: string | null
        }
        Update: {
          appeals_filed_against?: number | null
          appeals_lost?: number | null
          appeals_won?: number | null
          average_payment_time_hours?: number | null
          average_rating?: number | null
          completion_rate?: number | null
          created_at?: string | null
          ghosting_incidents?: number | null
          id?: string
          last_calculated_at?: string | null
          on_time_payment_rate?: number | null
          organization_id?: string | null
          overall_score?: number | null
          payment_reliability_score?: number | null
          professionalism_score?: number | null
          repeat_hire_percentage?: number | null
          response_time_hours?: number | null
          responsiveness_score?: number | null
          scope_clarity_score?: number | null
          scope_creep_incidents?: number | null
          total_contracts_completed?: number | null
          total_contracts_posted?: number | null
          total_reviews?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_trust_scores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_staking_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: number
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: number
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      portfolio_items: {
        Row: {
          case_study_url: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          freelancer_address: string
          github_url: string | null
          id: string
          images: Json | null
          is_featured: boolean | null
          is_verified: boolean | null
          live_url: string | null
          project_type: string | null
          skills_used: string[] | null
          tags: string[] | null
          thumbnail_url: string | null
          title: string
          updated_at: string | null
          verified_at: string | null
          verified_by: string | null
          videos: Json | null
        }
        Insert: {
          case_study_url?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          freelancer_address: string
          github_url?: string | null
          id?: string
          images?: Json | null
          is_featured?: boolean | null
          is_verified?: boolean | null
          live_url?: string | null
          project_type?: string | null
          skills_used?: string[] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string | null
          verified_at?: string | null
          verified_by?: string | null
          videos?: Json | null
        }
        Update: {
          case_study_url?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          freelancer_address?: string
          github_url?: string | null
          id?: string
          images?: Json | null
          is_featured?: boolean | null
          is_verified?: boolean | null
          live_url?: string | null
          project_type?: string | null
          skills_used?: string[] | null
          tags?: string[] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string | null
          verified_at?: string | null
          verified_by?: string | null
          videos?: Json | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string
          availability: string | null
          avatar_url: string | null
          badge_tier: string
          banner_url: string | null
          bio: string | null
          certifications: Json
          created_at: string
          display_name: string | null
          escrow_balance_usdc: number
          github: string | null
          guardians: Json
          hourly_rate_usdc: number | null
          intro_video_url: string | null
          is_premium: boolean
          kyc_attestation: string | null
          kyc_provider: string | null
          kyc_verified_at: string | null
          languages: string[] | null
          linkedin: string | null
          location: string | null
          premium_tx_hash: string | null
          recovery_status: string
          recovery_time_lock_hours: number
          reputation_score: number
          resume_filename: string | null
          resume_url: string | null
          role: string
          skills: string[]
          tagline: string | null
          timezone: string | null
          title: string | null
          twitter: string | null
          updated_at: string
          website: string | null
          wns_domain: string | null
          work_balance: number
          work_staked: number
          work_unstaking: number
          years_experience: number | null
        }
        Insert: {
          address: string
          availability?: string | null
          avatar_url?: string | null
          badge_tier?: string
          banner_url?: string | null
          bio?: string | null
          certifications?: Json
          created_at?: string
          display_name?: string | null
          escrow_balance_usdc?: number
          github?: string | null
          guardians?: Json
          hourly_rate_usdc?: number | null
          intro_video_url?: string | null
          is_premium?: boolean
          kyc_attestation?: string | null
          kyc_provider?: string | null
          kyc_verified_at?: string | null
          languages?: string[] | null
          linkedin?: string | null
          location?: string | null
          premium_tx_hash?: string | null
          recovery_status?: string
          recovery_time_lock_hours?: number
          reputation_score?: number
          resume_filename?: string | null
          resume_url?: string | null
          role?: string
          skills?: string[]
          tagline?: string | null
          timezone?: string | null
          title?: string | null
          twitter?: string | null
          updated_at?: string
          website?: string | null
          wns_domain?: string | null
          work_balance?: number
          work_staked?: number
          work_unstaking?: number
          years_experience?: number | null
        }
        Update: {
          address?: string
          availability?: string | null
          avatar_url?: string | null
          badge_tier?: string
          banner_url?: string | null
          bio?: string | null
          certifications?: Json
          created_at?: string
          display_name?: string | null
          escrow_balance_usdc?: number
          github?: string | null
          guardians?: Json
          hourly_rate_usdc?: number | null
          intro_video_url?: string | null
          is_premium?: boolean
          kyc_attestation?: string | null
          kyc_provider?: string | null
          kyc_verified_at?: string | null
          languages?: string[] | null
          linkedin?: string | null
          location?: string | null
          premium_tx_hash?: string | null
          recovery_status?: string
          recovery_time_lock_hours?: number
          reputation_score?: number
          resume_filename?: string | null
          resume_url?: string | null
          role?: string
          skills?: string[]
          tagline?: string | null
          timezone?: string | null
          title?: string | null
          twitter?: string | null
          updated_at?: string
          website?: string | null
          wns_domain?: string | null
          work_balance?: number
          work_staked?: number
          work_unstaking?: number
          years_experience?: number | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          budget_usdc: number
          created_at: string
          description: string | null
          id: string
          name: string
          organisation_id: string
          status: string
          updated_at: string
        }
        Insert: {
          budget_usdc?: number
          created_at?: string
          description?: string | null
          id?: string
          name: string
          organisation_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          budget_usdc?: number
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          organisation_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          bid_usdc: number
          bond_burned_work: number
          bond_rebate_work: number
          bond_staker_work: number
          bond_usd: number
          created_at: string
          fee_refundable: boolean
          fee_work: number
          freelancer_address: string
          id: string
          job_id: string
          message: string
          status: string
          updated_at: string
        }
        Insert: {
          bid_usdc?: number
          bond_burned_work?: number
          bond_rebate_work?: number
          bond_staker_work?: number
          bond_usd?: number
          created_at?: string
          fee_refundable?: boolean
          fee_work?: number
          freelancer_address: string
          id?: string
          job_id: string
          message: string
          status?: string
          updated_at?: string
        }
        Update: {
          bid_usdc?: number
          bond_burned_work?: number
          bond_rebate_work?: number
          bond_staker_work?: number
          bond_usd?: number
          created_at?: string
          fee_refundable?: boolean
          fee_work?: number
          freelancer_address?: string
          id?: string
          job_id?: string
          message?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      quest_claimed_badges: {
        Row: {
          badge_address: string
          campaign_id: string
          created_at: string
          id: string
          participant_address: string
          token_id: number
          token_uri: string
          tx_hash: string | null
        }
        Insert: {
          badge_address: string
          campaign_id: string
          created_at?: string
          id?: string
          participant_address: string
          token_id: number
          token_uri: string
          tx_hash?: string | null
        }
        Update: {
          badge_address?: string
          campaign_id?: string
          created_at?: string
          id?: string
          participant_address?: string
          token_id?: number
          token_uri?: string
          tx_hash?: string | null
        }
        Relationships: []
      }
      quest_nft_collections: {
        Row: {
          base_uri: string
          campaign_id: string
          collection_address: string
          created_at: string
          id: string
          name: string
          symbol: string
          tx_hash: string | null
        }
        Insert: {
          base_uri: string
          campaign_id: string
          collection_address: string
          created_at?: string
          id?: string
          name: string
          symbol: string
          tx_hash?: string | null
        }
        Update: {
          base_uri?: string
          campaign_id?: string
          collection_address?: string
          created_at?: string
          id?: string
          name?: string
          symbol?: string
          tx_hash?: string | null
        }
        Relationships: []
      }
      recovery_requests: {
        Row: {
          address: string
          contest_reason: string | null
          contested_at: string | null
          created_at: string
          finalized_at: string | null
          id: string
          method: string
          new_address: string
          old_address: string
          requested_at: string
          reviewer_notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          address: string
          contest_reason?: string | null
          contested_at?: string | null
          created_at?: string
          finalized_at?: string | null
          id?: string
          method?: string
          new_address: string
          old_address: string
          requested_at?: string
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          address?: string
          contest_reason?: string | null
          contested_at?: string | null
          created_at?: string
          finalized_at?: string | null
          id?: string
          method?: string
          new_address?: string
          old_address?: string
          requested_at?: string
          reviewer_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recovery_requests_address_fkey"
            columns: ["address"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["address"]
          },
        ]
      }
      referrals: {
        Row: {
          claimed_at: string | null
          created_at: string
          id: string
          qualified_at: string | null
          qualified_label: string | null
          referee_address: string
          referrer_address: string
          referrer_code: string
          reward_work: number
        }
        Insert: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          qualified_at?: string | null
          qualified_label?: string | null
          referee_address: string
          referrer_address: string
          referrer_code: string
          reward_work?: number
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          qualified_at?: string | null
          qualified_label?: string | null
          referee_address?: string
          referrer_address?: string
          referrer_code?: string
          reward_work?: number
        }
        Relationships: []
      }
      reputation_history: {
        Row: {
          address: string
          created_at: string
          id: string
          previous_score: number
          reason: string | null
          score: number
          source_id: string | null
          source_type: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          previous_score?: number
          reason?: string | null
          score: number
          source_id?: string | null
          source_type?: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          previous_score?: number
          reason?: string | null
          score?: number
          source_id?: string | null
          source_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reputation_history_address_fkey"
            columns: ["address"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["address"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string
          communication_rating: number | null
          created_at: string | null
          id: string
          is_public: boolean | null
          is_verified: boolean | null
          job_id: string | null
          professionalism_rating: number | null
          quality_rating: number | null
          rating: number
          response: string | null
          response_at: string | null
          reviewee_address: string
          reviewer_address: string
          reviewer_type: string
          timeliness_rating: number | null
          title: string | null
          updated_at: string | null
          would_work_again: boolean | null
        }
        Insert: {
          comment: string
          communication_rating?: number | null
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          is_verified?: boolean | null
          job_id?: string | null
          professionalism_rating?: number | null
          quality_rating?: number | null
          rating: number
          response?: string | null
          response_at?: string | null
          reviewee_address: string
          reviewer_address: string
          reviewer_type: string
          timeliness_rating?: number | null
          title?: string | null
          updated_at?: string | null
          would_work_again?: boolean | null
        }
        Update: {
          comment?: string
          communication_rating?: number | null
          created_at?: string | null
          id?: string
          is_public?: boolean | null
          is_verified?: boolean | null
          job_id?: string | null
          professionalism_rating?: number | null
          quality_rating?: number | null
          rating?: number
          response?: string | null
          response_at?: string | null
          reviewee_address?: string
          reviewer_address?: string
          reviewer_type?: string
          timeliness_rating?: number | null
          title?: string | null
          updated_at?: string | null
          would_work_again?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      support_submissions: {
        Row: {
          created_at: string
          email: string | null
          id: string
          message: string | null
          updated_at: string
          user_agent: string | null
          wallet_attempted: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          updated_at?: string
          user_agent?: string | null
          wallet_attempted?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          updated_at?: string
          user_agent?: string | null
          wallet_attempted?: string | null
        }
        Relationships: []
      }
      team_members: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          organisation_id: string
          role: string
          updated_at: string
          wallet_address: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          organisation_id: string
          role?: string
          updated_at?: string
          wallet_address?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          organisation_id?: string
          role?: string
          updated_at?: string
          wallet_address?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
      trust_score_history: {
        Row: {
          created_at: string | null
          entity_id: string
          entity_type: string
          id: string
          reason: string | null
          score: number
        }
        Insert: {
          created_at?: string | null
          entity_id: string
          entity_type: string
          id?: string
          reason?: string | null
          score: number
        }
        Update: {
          created_at?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          reason?: string | null
          score?: number
        }
        Relationships: []
      }
      verifications: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          provider: string | null
          provider_id: string | null
          updated_at: string | null
          user_address: string
          verification_data: Json | null
          verification_type: string
          verified: boolean | null
          verified_at: string | null
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          provider?: string | null
          provider_id?: string | null
          updated_at?: string | null
          user_address: string
          verification_data?: Json | null
          verification_type: string
          verified?: boolean | null
          verified_at?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          provider?: string | null
          provider_id?: string | null
          updated_at?: string | null
          user_address?: string
          verification_data?: Json | null
          verification_type?: string
          verified?: boolean | null
          verified_at?: string | null
        }
        Relationships: []
      }
      wns_names: {
        Row: {
          created_at: string
          id: string
          label: string
          owner_address: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          owner_address: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          owner_address?: string
        }
        Relationships: []
      }
      work_stake_events: {
        Row: {
          action: string
          address: string
          amount: number
          created_at: string
          id: string
          note: string | null
          status: string
          unlock_at: string | null
          updated_at: string
        }
        Insert: {
          action: string
          address: string
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          status?: string
          unlock_at?: string | null
          updated_at?: string
        }
        Update: {
          action?: string
          address?: string
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          status?: string
          unlock_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      work_swaps: {
        Row: {
          amount_in: number
          chain_id: number
          created_at: string
          id: string
          token_symbol: string
          tx_hash: string
          wallet_address: string
          work_out: number
        }
        Insert: {
          amount_in: number
          chain_id: number
          created_at?: string
          id?: string
          token_symbol: string
          tx_hash: string
          wallet_address: string
          work_out: number
        }
        Update: {
          amount_in?: number
          chain_id?: number
          created_at?: string
          id?: string
          token_symbol?: string
          tx_hash?: string
          wallet_address?: string
          work_out?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
