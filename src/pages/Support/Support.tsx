import { useState } from "react";

import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FileText,
  Headphones,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Send,
  ShieldAlert,
  UserRound,
  Wrench,
  X,
} from "lucide-react";

import "./Support.css";


type TicketStatus =
  | "OPEN"
  | "IN PROGRESS"
  | "RESOLVED";


type TicketPriority =
  | "CRITICAL"
  | "HIGH"
  | "NORMAL";


type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  created: string;
  assigned: string;
};


const initialTickets: Ticket[] = [

  {
    id: "INC-2048",
    title: "Camera feed intermittent",
    description:
      "Camera-17 is intermittently losing video frames.",
    category: "CAMERA NETWORK",
    priority: "HIGH",
    status: "IN PROGRESS",
    created: "18:11",
    assigned: "Network Operations",
  },

  {
    id: "INC-2047",
    title: "Backup storage warning",
    description:
      "Storage node is reporting reduced available capacity.",
    category: "STORAGE",
    priority: "NORMAL",
    status: "OPEN",
    created: "17:46",
    assigned: "Infrastructure",
  },

  {
    id: "INC-2046",
    title: "Weather API latency",
    description:
      "External weather service response time increased.",
    category: "WEATHER SERVICE",
    priority: "NORMAL",
    status: "RESOLVED",
    created: "16:28",
    assigned: "Platform Team",
  },

  {
    id: "INC-2045",
    title: "Tracking engine restart",
    description:
      "Tracking service required a controlled restart.",
    category: "AI SERVICES",
    priority: "HIGH",
    status: "RESOLVED",
    created: "15:52",
    assigned: "AI Operations",
  },

];


function Support() {

  const [tickets, setTickets] =
    useState<Ticket[]>(initialTickets);

  const [filter, setFilter] =
    useState<"ALL" | TicketStatus>("ALL");

  const [search, setSearch] =
    useState("");

  const [showCreate, setShowCreate] =
    useState(false);

  const [selectedTicket, setSelectedTicket] =
    useState<Ticket | null>(null);


  const visibleTickets =
    tickets.filter((ticket) => {

      const matchesFilter =
        filter === "ALL" ||
        ticket.status === filter;

      const searchValue =
        search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        ticket.id
          .toLowerCase()
          .includes(searchValue) ||
        ticket.title
          .toLowerCase()
          .includes(searchValue) ||
        ticket.category
          .toLowerCase()
          .includes(searchValue);

      return (
        matchesFilter &&
        matchesSearch
      );

    });


  const openCount =
    tickets.filter(
      (ticket) =>
        ticket.status === "OPEN"
    ).length;


  const progressCount =
    tickets.filter(
      (ticket) =>
        ticket.status === "IN PROGRESS"
    ).length;


  const resolvedCount =
    tickets.filter(
      (ticket) =>
        ticket.status === "RESOLVED"
    ).length;


  const createTicket = () => {

    const newTicket: Ticket = {

      id: `INC-${2050 + tickets.length}`,

      title:
        "New support request",

      description:
        "Support request created from ArborVision Control Center.",

      category:
        "SYSTEM OPERATIONS",

      priority:
        "NORMAL",

      status:
        "OPEN",

      created:
        "NOW",

      assigned:
        "Operations Desk",

    };


    setTickets([
      newTicket,
      ...tickets,
    ]);

    setShowCreate(false);

  };


  const resolveTicket = (
    ticketId: string
  ) => {

    setTickets((current) =>
      current.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              status: "RESOLVED",
            }
          : ticket
      )
    );


    if (
      selectedTicket?.id === ticketId
    ) {

      setSelectedTicket({
        ...selectedTicket,
        status: "RESOLVED",
      });

    }

  };


  return (
    <section className="support-page">


      {/* =====================================================
          HEADER
          ===================================================== */}

      <div className="support-header">

        <div>

          <div className="support-eyebrow">
            OPERATIONS / TECHNICAL SUPPORT
          </div>

          <h1>
            Support & Operations
          </h1>

          <p>
            Manage incidents, maintenance requests,
            system issues and operational escalations.
          </p>

        </div>


        <button
          type="button"
          className="create-ticket-button"
          onClick={() =>
            setShowCreate(true)
          }
        >

          <Plus size={13} />

          CREATE SUPPORT REQUEST

        </button>

      </div>



      {/* =====================================================
          SUMMARY
          ===================================================== */}

      <div className="support-summary">


        <SummaryCard
          icon={<AlertTriangle size={16} />}
          value={String(openCount)}
          label="OPEN INCIDENTS"
          tone="warning"
        />


        <SummaryCard
          icon={<Wrench size={16} />}
          value={String(progressCount)}
          label="IN PROGRESS"
          tone="active"
        />


        <SummaryCard
          icon={<CheckCircle2 size={16} />}
          value={String(resolvedCount)}
          label="RESOLVED"
          tone="normal"
        />


        <SummaryCard
          icon={<Clock3 size={16} />}
          value="14 min"
          label="AVG RESPONSE TIME"
          tone="neutral"
        />

      </div>



      {/* =====================================================
          OPERATIONS STATUS
          ===================================================== */}

      <div className="operations-banner">

        <div className="operations-banner-icon">

          <ShieldAlert size={18} />

        </div>


        <div className="operations-banner-content">

          <span>
            OPERATIONS DESK
          </span>

          <strong>
            FULLY OPERATIONAL
          </strong>

          <small>
            Support team is currently available
            for incident escalation.
          </small>

        </div>


        <div className="operations-contact">

          <span>
            ON-CALL ENGINEER
          </span>

          <strong>
            OPERATIONS DESK · ACTIVE
          </strong>

        </div>

      </div>



      {/* =====================================================
          SUPPORT CHANNELS
          ===================================================== */}

      <div className="support-channel-grid">


        <ChannelCard
          icon={<Headphones size={17} />}
          title="Operations Desk"
          description="24 / 7 internal technical support"
          action="OPEN DESK"
        />


        <ChannelCard
          icon={<Phone size={17} />}
          title="Emergency Line"
          description="Priority infrastructure escalation"
          action="+91 1800 000 000"
        />


        <ChannelCard
          icon={<Mail size={17} />}
          title="Technical Support"
          description="Submit a detailed technical request"
          action="support@arborvision"
        />


        <ChannelCard
          icon={<FileText size={17} />}
          title="Documentation"
          description="System manuals and operational procedures"
          action="VIEW DOCUMENTATION"
        />

      </div>



      {/* =====================================================
          INCIDENT TABLE
          ===================================================== */}

      <div className="support-panel">


        <div className="support-panel-header">

          <div>

            <div className="support-panel-kicker">
              INCIDENT MANAGEMENT
            </div>

            <h2>
              Support Requests
            </h2>

          </div>


          <div className="support-search">

            <Search size={11} />

            <input
              type="text"
              placeholder="Search incidents..."
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
            />

          </div>

        </div>



        {/* FILTERS */}

        <div className="support-filters">

          {(
            [
              "ALL",
              "OPEN",
              "IN PROGRESS",
              "RESOLVED",
            ] as const
          ).map((status) => (

            <button
              type="button"
              key={status}
              className={
                filter === status
                  ? "support-filter-active"
                  : ""
              }
              onClick={() =>
                setFilter(status)
              }
            >
              {status}
            </button>

          ))}

        </div>



        {/* TABLE */}

        <div className="ticket-table">

          <div className="ticket-table-head">

            <span>
              INCIDENT
            </span>

            <span>
              CATEGORY
            </span>

            <span>
              PRIORITY
            </span>

            <span>
              STATUS
            </span>

            <span>
              CREATED
            </span>

            <span>
              ASSIGNED
            </span>

          </div>


          {visibleTickets.map(
            (ticket) => (

              <button
                type="button"
                className="ticket-row"
                key={ticket.id}
                onClick={() =>
                  setSelectedTicket(
                    ticket
                  )
                }
              >

                <div className="ticket-main">

                  <strong>
                    {ticket.id}
                  </strong>

                  <span>
                    {ticket.title}
                  </span>

                </div>


                <span className="ticket-category">
                  {ticket.category}
                </span>


                <span
                  className={`ticket-priority priority-${ticket.priority.toLowerCase()}`}
                >
                  {ticket.priority}
                </span>


                <span
                  className={`ticket-status ticket-${ticket.status
                    .toLowerCase()
                    .replace(" ", "-")}`}
                >

                  <i />

                  {ticket.status}

                </span>


                <span className="ticket-time">
                  {ticket.created}
                </span>


                <span className="ticket-assigned">
                  {ticket.assigned}
                </span>

              </button>

            )
          )}

        </div>

      </div>



      {/* =====================================================
          ESCALATION PANEL
          ===================================================== */}

      <div className="support-bottom-grid">


        <div className="support-panel escalation-panel">

          <div className="support-panel-header">

            <div>

              <div className="support-panel-kicker">
                ESCALATION PROTOCOL
              </div>

              <h2>
                Incident Response
              </h2>

            </div>

            <ArrowUpRight size={15} />

          </div>


          <div className="escalation-steps">

            <EscalationStep
              number="01"
              title="Detection"
              description="AI or operator creates incident"
              active
            />

            <EscalationStep
              number="02"
              title="Verification"
              description="Operations team validates event"
              active
            />

            <EscalationStep
              number="03"
              title="Response"
              description="Assigned team takes action"
              active
            />

            <EscalationStep
              number="04"
              title="Resolution"
              description="Incident closed and documented"
              active={false}
            />

          </div>

        </div>



        <div className="support-panel team-panel">

          <div className="support-panel-header">

            <div>

              <div className="support-panel-kicker">
                OPERATIONS TEAM
              </div>

              <h2>
                Support Personnel
              </h2>

            </div>

            <UserRound size={15} />

          </div>


          <TeamMember
            name="Operations Desk"
            role="Primary Support"
            status="AVAILABLE"
          />

          <TeamMember
            name="Infrastructure Team"
            role="Network & Storage"
            status="AVAILABLE"
          />

          <TeamMember
            name="AI Operations"
            role="Detection & Tracking"
            status="AVAILABLE"
          />

        </div>

      </div>



      {/* =====================================================
          DETAIL MODAL
          ===================================================== */}

      {selectedTicket && (

        <div
          className="support-overlay"
          onClick={() =>
            setSelectedTicket(null)
          }
        >

          <div
            className="ticket-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="ticket-modal-header">

              <div>

                <span>
                  INCIDENT DETAILS
                </span>

                <h2>
                  {selectedTicket.id}
                </h2>

              </div>


              <button
                type="button"
                onClick={() =>
                  setSelectedTicket(null)
                }
              >

                <X size={15} />

              </button>

            </div>



            <div className="ticket-modal-title">

              <div>

                <span>
                  {selectedTicket.category}
                </span>

                <h3>
                  {selectedTicket.title}
                </h3>

              </div>


              <div
                className={`modal-priority priority-${selectedTicket.priority.toLowerCase()}`}
              >
                {selectedTicket.priority}
              </div>

            </div>



            <div className="ticket-description">

              <span>
                DESCRIPTION
              </span>

              <p>
                {selectedTicket.description}
              </p>

            </div>



            <div className="ticket-detail-grid">

              <div>

                <span>
                  STATUS
                </span>

                <strong>
                  {selectedTicket.status}
                </strong>

              </div>


              <div>

                <span>
                  CREATED
                </span>

                <strong>
                  {selectedTicket.created}
                </strong>

              </div>


              <div>

                <span>
                  ASSIGNED
                </span>

                <strong>
                  {selectedTicket.assigned}
                </strong>

              </div>


              <div>

                <span>
                  CHANNEL
                </span>

                <strong>
                  CONTROL CENTER
                </strong>

              </div>

            </div>



            <div className="ticket-modal-actions">

              {selectedTicket.status !==
                "RESOLVED" && (

                <button
                  type="button"
                  className="resolve-ticket"
                  onClick={() =>
                    resolveTicket(
                      selectedTicket.id
                    )
                  }
                >

                  <CheckCircle2 size={13} />

                  MARK AS RESOLVED

                </button>

              )}


              <button
                type="button"
                className="message-ticket"
              >

                <MessageSquare size={13} />

                CONTACT ASSIGNED TEAM

              </button>

            </div>

          </div>

        </div>

      )}



      {/* =====================================================
          CREATE MODAL
          ===================================================== */}

      {showCreate && (

        <div
          className="support-overlay"
          onClick={() =>
            setShowCreate(false)
          }
        >

          <div
            className="create-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >

            <div className="ticket-modal-header">

              <div>

                <span>
                  OPERATIONS
                </span>

                <h2>
                  New Support Request
                </h2>

              </div>


              <button
                type="button"
                onClick={() =>
                  setShowCreate(false)
                }
              >

                <X size={15} />

              </button>

            </div>



            <div className="create-form">

              <label>
                INCIDENT TITLE

                <input
                  type="text"
                  placeholder="Describe the issue"
                />

              </label>


              <label>
                CATEGORY

                <select defaultValue="SYSTEM">

                  <option value="SYSTEM">
                    SYSTEM OPERATIONS
                  </option>

                  <option value="CAMERA">
                    CAMERA NETWORK
                  </option>

                  <option value="AI">
                    AI SERVICES
                  </option>

                  <option value="DATABASE">
                    DATABASE
                  </option>

                  <option value="WEATHER">
                    WEATHER SERVICE
                  </option>

                </select>

              </label>


              <label>
                PRIORITY

                <select defaultValue="NORMAL">

                  <option>
                    NORMAL
                  </option>

                  <option>
                    HIGH
                  </option>

                  <option>
                    CRITICAL
                  </option>

                </select>

              </label>


              <label>
                DESCRIPTION

                <textarea
                  placeholder="Provide incident details..."
                  rows={5}
                />

              </label>

            </div>



            <button
              type="button"
              className="submit-request"
              onClick={createTicket}
            >

              <Send size={13} />

              SUBMIT SUPPORT REQUEST

            </button>

          </div>

        </div>

      )}



      {/* =====================================================
          FOOTER
          ===================================================== */}

      <div className="support-footer">

        <div>

          <Headphones size={11} />

          ARBORVISION OPERATIONS SUPPORT

        </div>


        <div>

          RESPONSE TARGET · 15 MINUTES

        </div>

      </div>

    </section>
  );
}


/* =========================================================
   SUMMARY CARD
   ========================================================= */

type SummaryCardProps = {
  icon: React.ReactNode;
  value: string;
  label: string;
  tone: string;
};


function SummaryCard({
  icon,
  value,
  label,
  tone,
}: SummaryCardProps) {

  return (
    <div className="support-summary-card">

      <div
        className={`summary-icon summary-${tone}`}
      >
        {icon}
      </div>

      <div>

        <strong>
          {value}
        </strong>

        <span>
          {label}
        </span>

      </div>

    </div>
  );
}


/* =========================================================
   CHANNEL CARD
   ========================================================= */

type ChannelCardProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: string;
};


function ChannelCard({
  icon,
  title,
  description,
  action,
}: ChannelCardProps) {

  return (
    <div className="channel-card">

      <div className="channel-icon">
        {icon}
      </div>


      <div className="channel-content">

        <strong>
          {title}
        </strong>

        <span>
          {description}
        </span>

      </div>


      <div className="channel-action">

        {action}

        <ArrowUpRight size={11} />

      </div>

    </div>
  );
}


/* =========================================================
   ESCALATION STEP
   ========================================================= */

type EscalationStepProps = {
  number: string;
  title: string;
  description: string;
  active: boolean;
};


function EscalationStep({
  number,
  title,
  description,
  active,
}: EscalationStepProps) {

  return (
    <div
      className={`escalation-step ${
        active
          ? "step-active"
          : ""
      }`}
    >

      <div className="step-number">
        {number}
      </div>


      <div>

        <strong>
          {title}
        </strong>

        <span>
          {description}
        </span>

      </div>

    </div>
  );
}


/* =========================================================
   TEAM MEMBER
   ========================================================= */

type TeamMemberProps = {
  name: string;
  role: string;
  status: string;
};


function TeamMember({
  name,
  role,
  status,
}: TeamMemberProps) {

  return (
    <div className="team-member">

      <div className="team-avatar">
        <UserRound size={13} />
      </div>


      <div>

        <strong>
          {name}
        </strong>

        <span>
          {role}
        </span>

      </div>


      <div className="team-status">

        <span />

        {status}

      </div>

    </div>
  );
}


export default Support;
