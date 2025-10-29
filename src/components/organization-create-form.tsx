"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { api } from "@/trpc/react";
import { toast } from "sonner";

const createOrganizationSchema = z.object({
  name: z.string().min(1, "Organization name is required").max(100, "Organization name must be less than 100 characters"),
});

type CreateOrganizationForm = z.infer<typeof createOrganizationSchema>;

interface OrganizationCreateFormProps {
  onSuccess?: (newOrgId?: string) => void;
  children?: React.ReactNode;
}

export function OrganizationCreateForm({ onSuccess }: OrganizationCreateFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const createOrganization = api.organization.create.useMutation({
    onSuccess: (data) => {
      toast.success("Organization created successfully!");
      onSuccess?.(data.id);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const form = useForm<CreateOrganizationForm>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: {
      name: "",
    },
  });

  async function onSubmit(data: CreateOrganizationForm) {
    setIsLoading(true);
    try {
      await createOrganization.mutateAsync(data);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Organization Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter organization name" {...field} />
              </FormControl>
              <FormDescription>
                This is the name that will be displayed to all members.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? "Creating..." : "Create Organization"}
        </Button>
      </form>
    </Form>
  );
}
