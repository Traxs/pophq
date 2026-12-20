import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App, Validations } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import { Match, Template } from "aws-cdk-lib/assertions";
import { AwsSolutionsChecks } from "cdk-nag";
import { beforeAll, describe, expect, it } from "vitest";
import { AppStack } from "../lib/app-stack.js";
import { AppStage } from "../lib/app-stage.js";
import { CERTIFICATE_REGION, PROD } from "../lib/config.js";
import { PipelineStack } from "../lib/pipeline-stack.js";
import { SiteCertificateStack } from "../lib/site-certificate-stack.js";

function fakeWebDist(): string {
  const dir = mkdtempSync(join(tmpdir(), "pophq-web-"));
  mkdirSync(join(dir, "assets"));
  writeFileSync(join(dir, "index.html"), "<!doctype html><title>POP HQ</title>");
  writeFileSync(join(dir, "assets", "app-abc123.js"), "console.log(1)");
  return dir;
}

// Same feature flags as `cdk synth` (cdk.json), so tests check what actually deploys.
const { context } = JSON.parse(readFileSync(new URL("../cdk.json", import.meta.url), "utf8")) as {
  context: Record<string, unknown>;
};
const newApp = () => new App({ context });

/** An app that runs cdk-nag like bin/pophq.ts: any unacknowledged finding makes synth throw. */
function nagApp(): App {
  const app = newApp();
  Validations.of(app).addPlugins(new AwsSolutionsChecks(app));
  return app;
}

describe("AppStack", () => {
  let template: Template;

  beforeAll(() => {
    const app = nagApp();
    const stack = new AppStack(app, "Test", { env: PROD, webAssetPath: fakeWebDist() });
    app.synth(); // throws on cdk-nag findings
    template = Template.fromStack(stack);
  });

  it("limits rally statistics access to GetItem on POP's aggregate record", () => {
    template.hasResourceProperties("AWS::IAM::Policy", { PolicyDocument: { Statement: Match.arrayWith([
      Match.objectLike({Action:"dynamodb:GetItem",Effect:"Allow",Condition:{"ForAllValues:StringEquals":{"dynamodb:LeadingKeys":["BATTLE_STATS#1377550094559346771"]}}})
    ]) } });
  });

  it("fails synth on a new, unacknowledged cdk-nag finding", () => {
    const app = nagApp();
    const stack = new AppStack(app, "Test", { env: PROD, webAssetPath: fakeWebDist() });
    new iam.Role(stack, "TooBroad", { assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com") }).addToPolicy(
      new iam.PolicyStatement({ actions: ["dynamodb:*"], resources: ["*"] }),
    );
    expect(() => app.synth()).toThrow();
  });

  it("keeps the table schema in sync with the local table", () => {
    template.hasResourceProperties("AWS::DynamoDB::GlobalTable", {
      KeySchema: [
        { AttributeName: "PK", KeyType: "HASH" },
        { AttributeName: "SK", KeyType: "RANGE" },
      ],
      GlobalSecondaryIndexes: [
        Match.objectLike({
          IndexName: "GSI1",
          KeySchema: [
            { AttributeName: "GSI1PK", KeyType: "HASH" },
            { AttributeName: "GSI1SK", KeyType: "RANGE" },
          ],
        }),
      ],
      StreamSpecification: { StreamViewType: "NEW_AND_OLD_IMAGES" },
      TimeToLiveSpecification: { AttributeName: "expiresAtEpoch", Enabled: true },
      Replicas: [Match.objectLike({ DeletionProtectionEnabled: true, PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true } })],
    });
  });

  it("retains data stores on stack deletion", () => {
    template.hasResource("AWS::DynamoDB::GlobalTable", { DeletionPolicy: "Retain" });
    template.hasResource("AWS::Cognito::UserPool", { DeletionPolicy: "Retain" });
    template.hasResource("AWS::S3::Bucket", { DeletionPolicy: "Retain" });
  });

  it("keeps imported evidence private, retained and versioned", () => {
    template.hasResourceProperties("AWS::S3::Bucket", {
      VersioningConfiguration: { Status: "Enabled" },
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
    template.hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ EVIDENCE_BUCKET_NAME: Match.anyValue() }) },
    });
  });

  it("runs the API on Node 24 arm64 without secrets in its environment", () => {
    template.hasResourceProperties("AWS::Lambda::Function", {
      Runtime: "nodejs24.x",
      Architectures: ["arm64"],
      Environment: {
        Variables: Match.objectLike({ TABLE_NAME: Match.anyValue(), OIDC_ISSUER: Match.anyValue() }),
      },
    });
    const fns = template.findResources("AWS::Lambda::Function");
    for (const fn of Object.values(fns)) {
      const vars = Object.keys((fn.Properties?.Environment?.Variables ?? {}) as Record<string, unknown>);
      expect(vars.filter((v) => /SECRET|TOKEN|PASSWORD|KEY/i.test(v))).toEqual([]);
    }
  });

  it("is invite-only", () => {
    template.hasResourceProperties("AWS::Cognito::UserPool", {
      AdminCreateUserConfig: { AllowAdminCreateUserOnly: true },
      DeletionProtection: "ACTIVE",
      Policies: { PasswordPolicy: Match.objectLike({ MinimumLength: 14 }) },
    });
    template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
      GenerateSecret: false,
      AllowedOAuthFlows: ["code"],
      ExplicitAuthFlows: ["ALLOW_USER_AUTH"],
      RefreshTokenRotation: { Feature: "ENABLED", RetryGracePeriodSeconds: 60 },
      RefreshTokenValidity: 129_600, // 90 days, in minutes
      AccessTokenValidity: 60,
      EnableTokenRevocation: true,
    });
    template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
      GenerateSecret: false,
      AllowedOAuthFlows: ["code"],
      ExplicitAuthFlows: ["ALLOW_USER_PASSWORD_AUTH"],
      RefreshTokenRotation: { Feature: "ENABLED", RetryGracePeriodSeconds: 60 },
      EnableTokenRevocation: true,
    });
  });

  it("sends a strict Content Security Policy and other security headers", () => {
    const policy = JSON.stringify(template.findResources("AWS::CloudFront::ResponseHeadersPolicy"));
    for (const directive of ["default-src 'self'", "script-src 'self'", "frame-ancestors 'none'", "object-src 'none'"]) {
      expect(policy).toContain(directive);
    }
    expect(policy).not.toContain("unsafe-inline");
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).toContain("Permissions-Policy");
    const dist = JSON.stringify(template.findResources("AWS::CloudFront::Distribution"));
    expect(dist).toContain("ResponseHeadersPolicyId");
    expect(dist).not.toContain("67f7725c-6f97-4210-82d7-5512b31e9d03"); // managed SecurityHeadersPolicy
  });

  it("keeps a separate, protected history table fed by the main table's stream", () => {
    const tables = template.findResources("AWS::DynamoDB::GlobalTable");
    expect(Object.keys(tables)).toHaveLength(2);
    for (const t of Object.values(tables)) {
      expect(t.Properties?.Replicas?.[0]?.PointInTimeRecoverySpecification?.PointInTimeRecoveryEnabled).toBe(true);
      expect(t.DeletionPolicy).toBe("Retain");
    }
    template.hasResourceProperties("AWS::Lambda::EventSourceMapping", {
      StartingPosition: "TRIM_HORIZON",
      BisectBatchOnFunctionError: true,
      MaximumRetryAttempts: 3,
      DestinationConfig: Match.objectLike({ OnFailure: Match.anyValue() }),
    });
    template.resourceCountIs("AWS::SQS::Queue", 1);
  });

  it("rolls new API code out to 10% first and rolls back on errors", () => {
    template.hasResourceProperties("AWS::Lambda::Alias", { Name: "live" });
    template.hasResourceProperties("AWS::CodeDeploy::DeploymentGroup", {
      DeploymentConfigName: "CodeDeployDefault.LambdaCanary10Percent5Minutes",
      AutoRollbackConfiguration: Match.objectLike({
        Enabled: true,
        Events: Match.arrayWith(["DEPLOYMENT_FAILURE", "DEPLOYMENT_STOP_ON_ALARM"]),
      }),
      AlarmConfiguration: Match.objectLike({ Enabled: true }),
    });
    template.hasResourceProperties("AWS::CloudWatch::Alarm", {
      MetricName: "Errors",
      Namespace: "AWS/Lambda",
      Threshold: 1,
      ComparisonOperator: "GreaterThanOrEqualToThreshold",
    });
    // API Gateway must call the alias, not the unversioned function.
    const api = JSON.stringify(template.findResources("AWS::ApiGateway::Method"));
    expect(api).toContain("Live");
  });

  it("alerts the owner about server errors and repeated rejected requests", () => {
    template.hasResourceProperties("AWS::CloudWatch::Alarm", {
      MetricName: "5XXError",
      Namespace: "AWS/ApiGateway",
      Threshold: 1,
      AlarmActions: Match.anyValue(),
    });
    template.hasResourceProperties("AWS::CloudWatch::Alarm", {
      MetricName: "4XXError",
      Namespace: "AWS/ApiGateway",
      Period: 300,
      Threshold: 5,
      AlarmActions: Match.anyValue(),
    });
  });

  it("lets the API manage logins and check bot issuers in its own user pool only", () => {
    template.hasResourceProperties("AWS::IAM::Policy", {
      PolicyDocument: Match.objectLike({
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: [
              "cognito-idp:AdminCreateUser",
              "cognito-idp:AdminDeleteUser",
              "cognito-idp:AdminDisableUser",
              "cognito-idp:AdminEnableUser",
              "cognito-idp:AdminGetUser",
              "cognito-idp:AdminListGroupsForUser",
              "cognito-idp:AdminSetUserPassword",
              "cognito-idp:AdminUserGlobalSignOut",
              "cognito-idp:ListUsers",
            ],
            Effect: "Allow",
            Resource: Match.objectLike({ "Fn::GetAtt": Match.arrayWith(["Arn"]) }),
          }),
        ]),
      }),
    });
    const policies = JSON.stringify(template.findResources("AWS::IAM::Policy"));
    expect(policies).not.toContain("cognito-idp:*");
  });

  it("defines the app roles as Cognito groups", () => {
    for (const name of ["owner", "officer", "player"]) {
      template.hasResourceProperties("AWS::Cognito::UserPoolGroup", { GroupName: name });
    }
  });

  it("uses managed login with emailed one-time codes", () => {
    template.hasResourceProperties("AWS::Cognito::UserPoolDomain", { ManagedLoginVersion: 2 });
    template.hasResourceProperties("AWS::Cognito::UserPool", {
      Policies: Match.objectLike({ SignInPolicy: { AllowedFirstAuthFactors: ["PASSWORD", "EMAIL_OTP"] } }),
    });
    template.hasResourceProperties("AWS::Cognito::ManagedLoginBranding", {
      Settings: Match.objectLike({ categories: Match.objectLike({ global: Match.objectLike({ colorSchemeMode: "DYNAMIC" }) }) }),
      Assets: Match.arrayWith([
        Match.objectLike({ Category: "FORM_LOGO", ColorMode: "LIGHT", Extension: "PNG" }),
        Match.objectLike({ Category: "FAVICON_ICO", ColorMode: "DARK", Extension: "ICO" }),
        Match.objectLike({ Category: "FAVICON_SVG", ColorMode: "DARK", Extension: "SVG" }),
      ]),
    });
    template.resourceCountIs("AWS::Cognito::ManagedLoginBranding", 2);
    // Branding images are inlined into the template, which CloudFormation caps at 1 MB.
    expect(JSON.stringify(template.toJSON()).length).toBeLessThan(900_000);
  });

  it("routes /v1/* to the API uncached and keeps the bucket private", () => {
    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        CacheBehaviors: [
          Match.objectLike({
            PathPattern: "/v1/*",
            ViewerProtocolPolicy: "https-only",
            CachePolicyId: "4135ea2d-6df8-44a3-9df3-4b5a84be39ad", // CachingDisabled
          }),
        ],
        DefaultCacheBehavior: Match.objectLike({ ViewerProtocolPolicy: "redirect-to-https" }),
      }),
    });
    template.hasResourceProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });
  it("requires the CloudFront API key on every API method and caps requests per day", () => {
    const methods = Object.values(template.findResources("AWS::ApiGateway::Method"));
    expect(methods.length).toBeGreaterThan(0);
    for (const m of methods) expect(m.Properties?.ApiKeyRequired).toBe(true);
    template.hasResourceProperties("AWS::ApiGateway::UsagePlan", {
      Quota: { Limit: 20_000, Period: "DAY" },
      Throttle: { RateLimit: 20, BurstLimit: 40 },
    });
    template.resourceCountIs("AWS::ApiGateway::UsagePlanKey", 1);
    const dist = JSON.stringify(template.findResources("AWS::CloudFront::Distribution"));
    expect(dist).toContain('"HeaderName":"x-api-key"');
  });

  it("alerts at the $10 budget and trips the kill switch at $20", () => {
    template.hasResourceProperties("AWS::SSM::Parameter", { Name: "/pophq/kill-switch", Value: "off" });
    template.hasResourceProperties("AWS::Budgets::Budget", {
      Budget: Match.objectLike({
        // The name has to change with the amounts: a notification change replaces the budget.
        BudgetName: "pophq-monthly-10-trip-20",
        BudgetLimit: { Amount: 10, Unit: "USD" },
        TimeUnit: "MONTHLY",
        BudgetType: "COST",
      }),
      NotificationsWithSubscribers: Match.arrayWith([
        Match.objectLike({ Notification: Match.objectLike({ NotificationType: "FORECASTED", Threshold: 100 }) }),
        Match.objectLike({
          Notification: Match.objectLike({ NotificationType: "ACTUAL", Threshold: 20, ThresholdType: "ABSOLUTE_VALUE" }),
        }),
      ]),
    });
    template.hasResourceProperties("AWS::Lambda::Function", {
      Environment: { Variables: Match.objectLike({ KILL_SWITCH_PARAMETER: Match.anyValue(), OIDC_ISSUER: Match.anyValue() }) },
    });
  });

  it("counts only POP HQ's tagged costs, so other projects in the account cannot trip the kill switch", () => {
    template.hasResourceProperties("AWS::Budgets::Budget", {
      Budget: Match.objectLike({ CostFilters: { TagKeyValue: ["user:Project$pophq"] } }),
    });
    // The filter only works if the resources carry the tag: check the ones that cost money.
    for (const type of ["AWS::Lambda::Function", "AWS::DynamoDB::GlobalTable", "AWS::S3::Bucket", "AWS::CloudFront::Distribution"]) {
      const resources = Object.entries(template.findResources(type));
      expect(resources.length, type).toBeGreaterThan(0);
      for (const [id, r] of resources) {
        const props = r.Properties as Record<string, unknown> | undefined;
        const tags = JSON.stringify(props?.Tags ?? props?.Replicas ?? props?.DistributionConfig ?? props);
        expect(tags, `${type} ${id}`).toContain('"Key":"Project","Value":"pophq"');
      }
    }
  });

  it("keeps the alert email out of the template", () => {
    const json = JSON.stringify(template.toJSON());
    expect(json).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(Object.values(template.toJSON().Parameters ?? {})).toContainEqual(
      expect.objectContaining({ Type: "AWS::SSM::Parameter::Value<String>", Default: "/pophq/alerts/email" }),
    );
  });
});

describe("PipelineStack", () => {
  let template: Template;

  beforeAll(() => {
    const app = nagApp();
    const stack = new PipelineStack(app, "PopHqPipeline", { env: PROD, webAssetPath: fakeWebDist() });
    app.synth(); // throws on cdk-nag findings, including inside the Prod stage
    template = Template.fromStack(stack);
  });

  it("builds from the GitHub main branch through a connection", () => {
    template.hasResourceProperties("AWS::CodeStarConnections::Connection", { ProviderType: "GitHub" });
    template.hasResourceProperties("AWS::CodePipeline::Pipeline", {
      PipelineType: "V2",
      Stages: Match.arrayWith([
        Match.objectLike({
          Name: "Source",
          Actions: [
            Match.objectLike({
              Configuration: Match.objectLike({ FullRepositoryId: "Traxs/pophq", BranchName: "main" }),
            }),
          ],
        }),
      ]),
    });
  });

  it("runs the checks before synth and smoke-tests after deploy", () => {
    const buildSpecs = JSON.stringify(template.findResources("AWS::CodeBuild::Project"));
    for (const cmd of ["npm ci", "npm run lint", "npm run typecheck", "npm run test:unit", "npm run build"]) {
      expect(buildSpecs).toContain(cmd);
    }
    expect(buildSpecs).toContain("/v1/health");
    expect(buildSpecs).toMatch(/DIRECT_API\}v1\/health.*403/);
  });

  it("deploys the Prod stage with self-mutation", () => {
    const stages = template.findResources("AWS::CodePipeline::Pipeline");
    const names = JSON.stringify(stages);
    expect(names).toContain("UpdatePipeline");
    expect(names).toContain("Prod");
  });
});

describe("AppStage", () => {
  it("runs cdk-nag inside the stage", () => {
    const app = newApp(); // no app-level plugin: the stage's own checks must catch it
    const stage = new AppStage(app, "Prod", { env: PROD, webAssetPath: fakeWebDist() });
    new iam.Role(stage.app, "TooBroad", { assumedBy: new iam.ServicePrincipal("lambda.amazonaws.com") }).addToPolicy(
      new iam.PolicyStatement({ actions: ["s3:*"], resources: ["*"] }),
    );
    expect(() => app.synth()).toThrow();
  });
});

describe("custom domain (P2.1)", () => {
  const SITE = { domainName: "pophq.example", hostedZoneId: "Z0123456789ABCDEFGHIJ" };

  it("changes nothing until a domain is configured", () => {
    const app = nagApp();
    const stack = new AppStack(app, "NoDomain", { env: PROD, webAssetPath: fakeWebDist() });
    app.synth();
    const template = Template.fromStack(stack);

    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({ Aliases: Match.absent() }),
    });
    template.resourceCountIs("AWS::Route53::RecordSet", 0);
    // One callback, not the same one twice: the de-duplication must hold for unresolved tokens.
    const client = Object.values(template.findResources("AWS::Cognito::UserPoolClient"))[0] as {
      Properties: { CallbackURLs: unknown[] };
    };
    expect(client.Properties.CallbackURLs).toHaveLength(1);
  });

  it("serves the app on the domain, with DNS records and both sign-in origins during the move", () => {
    const app = nagApp();
    const certificateStack = new SiteCertificateStack(app, "Cert", {
      env: { account: PROD.account, region: CERTIFICATE_REGION },
      crossRegionReferences: true,
      ...SITE,
    });
    const stack = new AppStack(app, "WithDomain", {
      env: PROD,
      crossRegionReferences: true,
      webAssetPath: fakeWebDist(),
      site: { ...SITE, certificate: certificateStack.certificate },
    });
    // The cross-region reference is the part most likely to fail at deploy; synth proves CDK
    // accepts it, and nag proves the new resources raise no findings.
    app.synth();
    const template = Template.fromStack(stack);

    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        Aliases: ["pophq.example", "www.pophq.example"],
        ViewerCertificate: Match.objectLike({ SslSupportMethod: "sni-only" }),
      }),
    });
    for (const name of ["pophq.example.", "www.pophq.example."]) {
      template.hasResourceProperties("AWS::Route53::RecordSet", { Name: name, Type: "A" });
      template.hasResourceProperties("AWS::Route53::RecordSet", { Name: name, Type: "AAAA" });
    }
    // www has to redirect on every path, including the API behavior, which has no SPA rewrite.
    const functions = Object.values(template.findResources("AWS::CloudFront::Function")) as {
      Properties: { FunctionCode: string };
    }[];
    expect(functions).toHaveLength(2);
    for (const fn of functions) expect(fn.Properties.FunctionCode).toContain('"www.pophq.example"');
    const [distribution] = Object.values(template.findResources("AWS::CloudFront::Distribution")) as {
      Properties: { DistributionConfig: { CacheBehaviors: { PathPattern: string; FunctionAssociations?: unknown[] }[] } };
    }[];
    const api = distribution?.Properties.DistributionConfig.CacheBehaviors.find((b) => b.PathPattern === "/v1/*");
    expect(api?.FunctionAssociations).toHaveLength(1);

    const client = Object.values(template.findResources("AWS::Cognito::UserPoolClient"))[0] as {
      Properties: { CallbackURLs: unknown[]; LogoutURLs: unknown[] };
    };
    // The new domain and the old CloudFront name, so nobody mid-session is locked out.
    expect(client.Properties.CallbackURLs).toContain("https://pophq.example/callback");
    expect(client.Properties.CallbackURLs).toHaveLength(2);
    expect(client.Properties.LogoutURLs).toContain("https://pophq.example");

    template.hasOutput("Url", { Value: "https://pophq.example" });
  });

  it("issues the certificate in us-east-1 by DNS, covering www too", () => {
    const app = newApp();
    const stack = new SiteCertificateStack(app, "CertOnly", {
      env: { account: PROD.account, region: CERTIFICATE_REGION },
      ...SITE,
    });
    expect(stack.region).toBe("us-east-1");
    Template.fromStack(stack).hasResourceProperties("AWS::CertificateManager::Certificate", {
      DomainName: "pophq.example",
      SubjectAlternativeNames: ["www.pophq.example"],
      ValidationMethod: "DNS",
    });
  });
});

describe("pipeline with a custom domain", () => {
  it("synthesises cleanly under cdk-nag once a domain is configured", () => {
    // The regression this guards: deploying the certificate to us-east-1 makes CDK Pipelines add
    // a cross-region support stack whose replication bucket failed cdk-nag. Building the stacks
    // directly never showed it — only the whole pipeline does.
    const app = nagApp();
    new PipelineStack(app, "PopHqPipeline", {
      env: PROD,
      webAssetPath: fakeWebDist(),
      site: { domainName: "pophq.example", hostedZoneId: "Z0123456789ABCDEFGHIJ" },
    });
    expect(() => app.synth()).not.toThrow();
  });
});
