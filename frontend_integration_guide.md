# Tranzect Banking Ledger - Frontend Integration Guide

> [!NOTE]
> This document provides a comprehensive guide for Frontend Developers integrating with the Tranzect Banking Ledger backend. It covers the architecture, features, available APIs, and the intended user flows.

## 1. System Overview & Architecture

The backend is a robust Node.js/Express application using MongoDB (Mongoose) for data persistence. To ensure financial integrity, it uses an **immutable ledger pattern** for balances. Instead of storing a mutable balance field on an account, the balance is calculated on-the-fly by aggregating all credit and debit entries in the ledger.

### Core Data Entities
*   **User**: Handles authentication and holds basic user details. A user can be a standard user or a `SystemUser` (staff).
*   **Account**: Belongs to a User. Contains `status` (ACTIVE, FROZEN, CLOSED) and `currency` (default: INR).
*   **Transaction**: Records fund transfers between accounts. Tracks `status` (PENDING, COMPLETED, FAILED, REVERSED) and requires an `idempotencyKey` to safely handle network retries.
*   **Ledger**: Immutable, append-only records of `CREDIT` and `DEBIT`. Modifying or deleting ledger entries is strictly prohibited at the database level.

> [!IMPORTANT]
> **Idempotency Keys**: For any API creating a transaction, the frontend **MUST** generate and send a unique `idempotencyKey` (like a UUIDv4). This prevents accidental duplicate charges if the user clicks "Send" twice or if the network request is retried.

---

## 2. Detailed Description of Features

### Authentication & Authorization
*   Standard JWT-based authentication via cookies/headers.
*   Distinguishes between standard users and system users (e.g., for cash deposits).
*   Token blacklisting is supported for secure logout.

### Account Management
*   Users can create multiple accounts under their profile.
*   Account balances are calculated dynamically from the ledger. A brand new account without ledger entries will return a balance of `0`.

### Transaction Management
*   **Transfers**: Move money from one account (`fromAccount`) to another (`toAccount`).
*   **Cash Deposits**: A special transaction type restricted to System Users to credit money directly into an account without a sender account.

---

## 3. Curated APIs for Integration

> [!TIP]
> Ensure that all protected routes include the JWT authentication token (typically handled via HTTP-only cookies or Authorization header depending on the backend's exact config).

### Auth APIs
| Method | Endpoint | Description | Payload / Body |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register a new user | `{ "name": "...", "email": "...", "password": "..." }` |
| **POST** | `/api/auth/login` | Login user and receive token | `{ "email": "...", "password": "..." }` |
| **POST** | `/api/auth/logout` | Logout user | *None* |

### Account APIs
| Method | Endpoint | Description | Payload / Body |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/accounts/` | Create a new account | *None required (Uses authenticated User ID)* |
| **GET** | `/api/accounts/` | Get all accounts for the user | *None* |
| **GET** | `/api/accounts/balance/:accountId` | Get the balance of a specific account | *None* |

### Transaction APIs
| Method | Endpoint | Description | Payload / Body |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/transactions/` | Initiate a transfer | `{ "fromAccount": "<id>", "toAccount": "<id>", "amount": 100, "idempotencyKey": "<uuid>" }` |
| **POST** | `/api/transactions/cashDeposit` | Cash deposit (System Users only) | `{ "toAccount": "<id>", "amount": 100, "idempotencyKey": "<uuid>" }` |

---

## 4. Intended User Flow (Frontend)

Below is the standard flow a user should experience when interacting with the Frontend application.

```mermaid
flowchart TD
    Start(("Start")) --> AuthCheck{"Is Authenticated?"}
    
    AuthCheck -->|No| LoginRegister["Login / Register Page"]
    LoginRegister -->|Success| Dashboard
    
    AuthCheck -->|Yes| Dashboard["Dashboard"]
    
    Dashboard --> FetchAccounts["Fetch User Accounts<br>GET /api/accounts/"]
    FetchAccounts --> FetchBalances["Fetch Balances for Accounts<br>GET /api/accounts/balance/:id"]
    
    FetchBalances --> UI["Display Accounts & Balances"]
    
    UI --> ActionCreateAccount("Create New Account")
    ActionCreateAccount --> |POST /api/accounts/| FetchAccounts
    
    UI --> ActionTransfer("Initiate Transfer")
    ActionTransfer --> InputDetails["Input: To Account ID, Amount"]
    InputDetails --> GenerateUUID["Generate Idempotency Key (UUID)"]
    GenerateUUID --> SubmitTransfer["Submit Transfer<br>POST /api/transactions/"]
    
    SubmitTransfer --> |Success| FetchBalances
    SubmitTransfer --> |Error| ShowError["Display Error Message"]
```

### Flow Breakdown for the Dev:
1. **App Initialization**: Check if the user has a valid session. Route to `/login` if not.
2. **Dashboard Load**: Call `GET /api/accounts/` to list the user's accounts. For each account returned, you may need to call `GET /api/accounts/balance/:accountId` to populate the current balances.
3. **Making a Transfer**: 
    *   Provide a dropdown to select the source account (`fromAccount`).
    *   Provide an input for the destination account (`toAccount`) and `amount`.
    *   *Crucial Step*: Before making the API call, use a library like `uuid` to generate an `idempotencyKey`.
    *   Call `POST /api/transactions/` with the payload.
    *   On success, refresh the account balances.
